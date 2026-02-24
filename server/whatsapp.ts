import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import { Server } from 'socket.io';
import { storage } from './storage';

export let whatsappClient: InstanceType<typeof Client>;
export let currentQr: string | undefined;
export let currentStatus: 'connected' | 'disconnected' | 'qr' = 'disconnected';

export function setupWhatsApp(io: Server) {
  whatsappClient = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      executablePath: process.env.CHROME_PATH || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  });

  whatsappClient.on('qr', (qr) => {
    currentQr = qr;
    currentStatus = 'qr';
    io.emit('whatsapp_status', { status: currentStatus, qr });
    console.log('WhatsApp QR Code received');
  });

  whatsappClient.on('ready', () => {
    currentQr = undefined;
    currentStatus = 'connected';
    io.emit('whatsapp_status', { status: currentStatus });
    console.log('WhatsApp Client is ready!');
  });

  whatsappClient.on('disconnected', () => {
    currentStatus = 'disconnected';
    currentQr = undefined;
    io.emit('whatsapp_status', { status: currentStatus });
    console.log('WhatsApp Client disconnected');
  });

  whatsappClient.on('message', async (msg) => {
    console.log('Message received:', msg.body);
    const contact = await msg.getContact();
    
    // Upsert contact
    const dbContact = await storage.upsertContact({
      phoneNumber: contact.id._serialized,
      name: contact.pushname || contact.name || 'Unknown',
      profilePicUrl: await contact.getProfilePicUrl().catch(() => null),
    });

    // Get or create conversation
    let conversation = await storage.getConversationByContactId(dbContact.id);
    if (!conversation) {
      conversation = await storage.createConversation({
        contactId: dbContact.id,
        botMode: true,
        unreadCount: 0
      }) as any;
      conversation = await storage.getConversation(conversation!.id);
    }

    if (!conversation) return;

    // Save message
    const dbMessage = await storage.createMessage({
      conversationId: conversation.id,
      content: msg.body,
      fromMe: false,
      type: msg.type === 'chat' ? 'text' : msg.type,
      mediaUrl: msg.hasMedia ? 'media_placeholder' : null,
    });

    // Increase unread count
    conversation = await storage.updateConversation(conversation.id, {
      unreadCount: conversation.unreadCount + 1
    }) as any;
    conversation = await storage.getConversation(conversation.id);

    // Emit to socket
    io.emit('new_message', { conversation, message: dbMessage });

    // Handle Bot logic if botMode is true
    if (conversation!.botMode) {
      const settings = await storage.getSettings();
      
      // Basic bot logic
      if (settings.outOfOfficeEnabled) {
        msg.reply(settings.outOfOfficeMessage);
      } else {
        let responded = false;
        const lowerBody = msg.body.toLowerCase();
        
        // Keyword checking
        const keywords = settings.keywords as {keyword: string, response: string}[];
        for (const kw of keywords) {
          if (lowerBody.includes(kw.keyword.toLowerCase())) {
            msg.reply(kw.response);
            responded = true;
            break;
          }
        }

        // Menu checking
        if (!responded) {
          const menu = settings.menu as {option: string, response: string}[];
          const menuMatch = menu.find(m => m.option === msg.body.trim());
          if (menuMatch) {
            msg.reply(menuMatch.response);
            responded = true;
          }
        }

        if (!responded) {
          // If no match and no previous messages from me recently, send welcome + menu
          // Simple heuristic: just reply welcome message + menu options
          let replyText = settings.welcomeMessage;
          const menu = settings.menu as {option: string, response: string}[];
          if (menu.length > 0) {
            replyText += '\n\nOpções:\n' + menu.map(m => `Digite ${m.option} para ${m.response}`).join('\n');
          }
          msg.reply(replyText);
        }
      }
    }
  });

  whatsappClient.initialize();
}
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, hashPassword } from "./auth";
import { Server as SocketIOServer } from "socket.io";
import { setupWhatsApp, whatsappClient, currentStatus, currentQr } from "./whatsapp";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
    }
  });

  const passport = setupAuth(app);

  setupWhatsApp(io);

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json({ id: req.user!.id, username: req.user!.username });
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.json({ success: true });
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json({ id: req.user.id, username: req.user.username });
  });

  // Ensure authenticated for API routes
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.sendStatus(401);
  };

  app.get(api.whatsapp.status.path, requireAuth, (req, res) => {
    res.json({ status: currentStatus, qr: currentQr });
  });

  app.post(api.whatsapp.logout.path, requireAuth, async (req, res) => {
    if (whatsappClient) {
      await whatsappClient.logout();
    }
    res.json({ success: true });
  });

  app.get(api.conversations.list.path, requireAuth, async (req, res) => {
    const convos = await storage.getConversations();
    res.json(convos);
  });

  app.get(api.conversations.get.path, requireAuth, async (req, res) => {
    const convo = await storage.getConversation(Number(req.params.id));
    if (!convo) return res.sendStatus(404);
    res.json(convo);
  });

  app.patch(api.conversations.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.conversations.update.input.parse(req.body);
      const updated = await storage.updateConversation(Number(req.params.id), input);
      const full = await storage.getConversation(updated.id);
      
      io.emit('conversation_updated', full);
      
      res.json(full);
    } catch (e) {
      res.sendStatus(400);
    }
  });

  app.get(api.conversations.getMessages.path, requireAuth, async (req, res) => {
    const messages = await storage.getMessages(Number(req.params.id));
    res.json(messages);
  });

  app.post(api.conversations.sendMessage.path, requireAuth, async (req, res) => {
    try {
      const input = api.conversations.sendMessage.input.parse(req.body);
      const convo = await storage.getConversation(Number(req.params.id));
      if (!convo) return res.status(404).json({ message: "Conversation not found" });

      if (whatsappClient && currentStatus === 'connected') {
        await whatsappClient.sendMessage(convo.contact.phoneNumber, input.content);
      } else {
        return res.status(400).json({ message: "WhatsApp not connected" });
      }

      const msg = await storage.createMessage({
        conversationId: convo.id,
        content: input.content,
        fromMe: true,
        type: 'text',
        mediaUrl: null,
      });

      io.emit('new_message', { conversation: convo, message: msg });
      res.status(201).json(msg);
    } catch (e) {
      res.sendStatus(400);
    }
  });

  app.get(api.settings.get.path, requireAuth, async (req, res) => {
    const s = await storage.getSettings();
    res.json(s);
  });

  app.put(api.settings.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.settings.update.input.parse(req.body);
      const s = await storage.updateSettings(input);
      res.json(s);
    } catch (e) {
      res.sendStatus(400);
    }
  });

  seedDatabase().catch(console.error);

  return httpServer;
}

export async function seedDatabase() {
  const admin = await storage.getUserByUsername('admin');
  if (!admin) {
    const password = await hashPassword('admin123');
    await storage.createUser({ username: 'admin', password });
    console.log('Seeded admin user (admin / admin123)');
  }
}
import { db } from "./db";
import {
  users, contacts, conversations, messages, settings,
  type User, type InsertUser,
  type Contact, type InsertContact,
  type Conversation, type InsertConversation,
  type Message, type InsertMessage,
  type Settings, type InsertSettings,
  type ConversationWithContact
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Contacts
  getContactByPhone(phone: string): Promise<Contact | undefined>;
  upsertContact(contact: InsertContact): Promise<Contact>;

  // Conversations
  getConversations(): Promise<ConversationWithContact[]>;
  getConversation(id: number): Promise<ConversationWithContact | undefined>;
  getConversationByContactId(contactId: number): Promise<ConversationWithContact | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: number, updates: Partial<InsertConversation>): Promise<Conversation>;

  // Messages
  getMessages(conversationId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(updates: Partial<InsertSettings>): Promise<Settings>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getContactByPhone(phone: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.phoneNumber, phone));
    return contact;
  }

  async upsertContact(contact: InsertContact): Promise<Contact> {
    const existing = await this.getContactByPhone(contact.phoneNumber);
    if (existing) {
      const [updated] = await db.update(contacts)
        .set(contact)
        .where(eq(contacts.id, existing.id))
        .returning();
      return updated;
    }
    const [newContact] = await db.insert(contacts).values(contact).returning();
    return newContact;
  }

  async getConversations(): Promise<ConversationWithContact[]> {
    const allConvos = await db.select().from(conversations).orderBy(desc(conversations.updatedAt));
    const result: ConversationWithContact[] = [];
    for (const c of allConvos) {
      const [contact] = await db.select().from(contacts).where(eq(contacts.id, c.contactId));
      result.push({ ...c, contact });
    }
    return result;
  }

  async getConversation(id: number): Promise<ConversationWithContact | undefined> {
    const [c] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!c) return undefined;
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, c.contactId));
    return { ...c, contact };
  }

  async getConversationByContactId(contactId: number): Promise<ConversationWithContact | undefined> {
    const [c] = await db.select().from(conversations).where(eq(conversations.contactId, contactId));
    if (!c) return undefined;
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, c.contactId));
    return { ...c, contact };
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConvo] = await db.insert(conversations).values(conversation).returning();
    return newConvo;
  }

  async updateConversation(id: number, updates: Partial<InsertConversation>): Promise<Conversation> {
    const [updated] = await db.update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return updated;
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.timestamp);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMsg] = await db.insert(messages).values(message).returning();
    return newMsg;
  }

  async getSettings(): Promise<Settings> {
    const [setting] = await db.select().from(settings).limit(1);
    if (!setting) {
      const [newSetting] = await db.insert(settings).values({}).returning();
      return newSetting;
    }
    return setting;
  }

  async updateSettings(updates: Partial<InsertSettings>): Promise<Settings> {
    const current = await this.getSettings();
    const [updated] = await db.update(settings).set(updates).where(eq(settings.id, current.id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
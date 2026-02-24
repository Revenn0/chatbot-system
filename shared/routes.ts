import { z } from 'zod';
import { 
  insertUserSchema, 
  insertSettingsSchema, 
  users, 
  contacts, 
  conversations, 
  messages, 
  settings,
  ConversationWithContact
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// Zod schemas for complex responses
const contactSchema = z.custom<typeof contacts.$inferSelect>();
const conversationSchema = z.custom<typeof conversations.$inferSelect>();
const messageSchema = z.custom<typeof messages.$inferSelect>();
const settingsSchema = z.custom<typeof settings.$inferSelect>();

const conversationWithContactSchema = z.intersection(
  conversationSchema,
  z.object({
    contact: contactSchema,
    messages: z.array(messageSchema).optional(),
  })
);

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login' as const,
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.object({ id: z.number(), username: z.string() }),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout' as const,
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/me' as const,
      responses: {
        200: z.object({ id: z.number(), username: z.string() }),
        401: errorSchemas.unauthorized,
      },
    }
  },
  whatsapp: {
    status: {
      method: 'GET' as const,
      path: '/api/whatsapp/status' as const,
      responses: {
        200: z.object({
          status: z.enum(['connected', 'disconnected', 'qr']),
          qr: z.string().optional(),
        }),
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/whatsapp/logout' as const,
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    }
  },
  conversations: {
    list: {
      method: 'GET' as const,
      path: '/api/conversations' as const,
      responses: {
        200: z.array(conversationWithContactSchema),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/conversations/:id' as const,
      responses: {
        200: conversationWithContactSchema,
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/conversations/:id' as const,
      input: z.object({
        botMode: z.boolean().optional(),
        unreadCount: z.number().optional(),
      }),
      responses: {
        200: conversationSchema,
        404: errorSchemas.notFound,
      },
    },
    getMessages: {
      method: 'GET' as const,
      path: '/api/conversations/:id/messages' as const,
      responses: {
        200: z.array(messageSchema),
        404: errorSchemas.notFound,
      },
    },
    sendMessage: {
      method: 'POST' as const,
      path: '/api/conversations/:id/messages' as const,
      input: z.object({
        content: z.string(),
      }),
      responses: {
        201: messageSchema,
        404: errorSchemas.notFound,
        400: errorSchemas.validation,
      },
    }
  },
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/settings' as const,
      responses: {
        200: settingsSchema,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/settings' as const,
      input: insertSettingsSchema.partial(),
      responses: {
        200: settingsSchema,
        400: errorSchemas.validation,
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export const ws = {
  receive: {
    whatsapp_status: z.object({
      status: z.enum(['connected', 'disconnected', 'qr']),
      qr: z.string().optional(),
    }),
    new_message: z.object({
      conversation: conversationWithContactSchema,
      message: messageSchema,
    }),
    conversation_updated: conversationWithContactSchema,
  },
};

export type ConversationResponse = z.infer<typeof conversationWithContactSchema>;
export type MessageResponse = z.infer<typeof messageSchema>;
export type SettingsResponse = z.infer<typeof settingsSchema>;

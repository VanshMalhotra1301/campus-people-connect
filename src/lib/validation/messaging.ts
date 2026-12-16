import { z } from "zod";

export const MAX_CHAT_MESSAGE_LENGTH = 4000;
export const MAX_REQUEST_MESSAGE_LENGTH = 1000;

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid("Invalid conversation identifier"),
  messageType: z.enum(["text", "sticker"]).default("text"),
  content: z
    .string()
    .trim()
    .min(1, "Write a message before sending")
    .max(
      MAX_CHAT_MESSAGE_LENGTH,
      `Messages are limited to ${MAX_CHAT_MESSAGE_LENGTH} characters`,
    ),
  replyToMessageId: z.string().uuid().nullable().optional(),
});

export const editMessageSchema = z.object({
  messageId: z.string().uuid("Invalid message identifier"),
  content: z
    .string()
    .trim()
    .min(1, "Edited message cannot be empty")
    .max(
      MAX_CHAT_MESSAGE_LENGTH,
      `Messages are limited to ${MAX_CHAT_MESSAGE_LENGTH} characters`,
    ),
});

export const sendMessageRequestSchema = z.object({
  receiverId: z.string().uuid("Select a valid recipient"),
  initialMessage: z
    .string()
    .trim()
    .min(1, "Include a short introduction note")
    .max(
      MAX_REQUEST_MESSAGE_LENGTH,
      `Message requests are limited to ${MAX_REQUEST_MESSAGE_LENGTH} characters`,
    ),
});

export const messagingSettingsSchema = z.object({
  allowMessageRequests: z.boolean(),
  readReceiptsEnabled: z.boolean(),
  showOnlinePresence: z.boolean(),
});

export const wingmateRequestSchema = z.object({
  mode: z.enum([
    "starter",
    "funny",
    "flirty",
    "thoughtful",
    "topics",
    "continue",
  ]),
  peerName: z.string().trim().max(60).optional(),
  sharedInterests: z.array(z.string().trim().max(40)).max(8).optional(),
  sharedPrompt: z
    .object({
      question: z.string().trim().max(180),
      answer: z.string().trim().max(240),
    })
    .nullable()
    .optional(),
  consentToContext: z.boolean(),
  selectedSnippets: z.array(z.string().trim().max(240)).max(4).optional(),
});

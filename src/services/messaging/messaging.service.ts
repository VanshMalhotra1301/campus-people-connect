import { getActiveBackendMode } from "@/lib/config/env";
import { supabaseMessagingRepository } from "@/repositories/messaging/supabase-messaging.repository";
import type {
  ChatConversationItem,
  ChatMessageItem,
  ConversationFilter,
  MessageRequestsOverview,
  MessagingPrivacySettings,
  ReportReasonType,
  WingmateMode,
  WingmateSuggestionResponse,
} from "@/types";

const isSupabaseBackend = () => getActiveBackendMode() === "supabase";

export const messagingService = {
  async openMatchConversation(matchId: string): Promise<string> {
    if (!isSupabaseBackend()) {
      return `demo-match-${matchId}`;
    }
    return supabaseMessagingRepository.createOrGetMatchConversation(matchId);
  },

  async sendMessageRequest(receiverId: string, initialMessage: string) {
    if (!isSupabaseBackend()) {
      return { alreadyConnected: false, requestId: `demo-req-${Date.now()}` };
    }
    return supabaseMessagingRepository.sendMessageRequest(
      receiverId,
      initialMessage,
    );
  },

  async respondToRequest(
    requestId: string,
    decision: "accept" | "decline" | "cancel",
  ) {
    if (!isSupabaseBackend()) {
      return { status: decision };
    }
    return supabaseMessagingRepository.respondToMessageRequest(
      requestId,
      decision,
    );
  },

  async getMessageRequestsOverview(): Promise<MessageRequestsOverview> {
    if (!isSupabaseBackend()) {
      return { incoming: [], sent: [], accepted: [], declined: [] };
    }
    return supabaseMessagingRepository.getMessageRequestsOverview();
  },

  async listConversations(
    filter: ConversationFilter = "all",
    search = "",
  ): Promise<ChatConversationItem[]> {
    if (!isSupabaseBackend()) return [];
    return supabaseMessagingRepository.listConversations(filter, search);
  },

  async getThread(params: {
    conversationId: string;
    limit?: number;
    cursorCreatedAt?: string | null;
    search?: string;
  }) {
    if (!isSupabaseBackend()) {
      throw new Error("Live messaging requires Supabase backend mode.");
    }
    return supabaseMessagingRepository.getConversationThread(params);
  },

  async sendMessage(input: {
    conversationId: string;
    content: string;
    messageType: "text" | "sticker";
    replyToMessageId?: string | null;
    clientNonce: string;
  }): Promise<ChatMessageItem> {
    if (!isSupabaseBackend()) {
      throw new Error("Live messaging requires Supabase backend mode.");
    }
    return supabaseMessagingRepository.sendMessage(input);
  },

  async editMessage(messageId: string, content: string) {
    if (!isSupabaseBackend()) {
      throw new Error("Live messaging requires Supabase backend mode.");
    }
    return supabaseMessagingRepository.editMessage(messageId, content);
  },

  async deleteMessage(messageId: string) {
    if (!isSupabaseBackend()) {
      throw new Error("Live messaging requires Supabase backend mode.");
    }
    return supabaseMessagingRepository.deleteMessage(messageId);
  },

  async toggleReaction(messageId: string, reaction: string) {
    if (!isSupabaseBackend()) return { added: true };
    return supabaseMessagingRepository.toggleReaction(messageId, reaction);
  },

  async markRead(conversationId: string, messageId?: string) {
    if (!isSupabaseBackend()) return { lastReadAt: new Date().toISOString() };
    return supabaseMessagingRepository.markConversationRead(
      conversationId,
      messageId,
    );
  },

  async updateConversationSettings(
    conversationId: string,
    patch: { isMuted?: boolean; isArchived?: boolean; softDelete?: boolean },
  ) {
    if (!isSupabaseBackend()) return;
    return supabaseMessagingRepository.updateMemberState(conversationId, patch);
  },

  async reportMessage(
    messageId: string,
    reason: ReportReasonType,
    description = "",
  ) {
    if (!isSupabaseBackend()) return;
    return supabaseMessagingRepository.reportMessage(
      messageId,
      reason,
      description,
    );
  },

  async getMessagingSettings(
    userId: string,
  ): Promise<MessagingPrivacySettings> {
    if (!isSupabaseBackend()) {
      return {
        userId,
        allowMessageRequests: true,
        readReceiptsEnabled: true,
        showOnlinePresence: true,
        updatedAt: new Date().toISOString(),
      };
    }
    return supabaseMessagingRepository.getMessagingSettings(userId);
  },

  async saveMessagingSettings(input: {
    allowMessageRequests: boolean;
    readReceiptsEnabled: boolean;
    showOnlinePresence: boolean;
  }): Promise<MessagingPrivacySettings> {
    if (!isSupabaseBackend()) {
      return {
        userId: "demo",
        ...input,
        updatedAt: new Date().toISOString(),
      };
    }
    return supabaseMessagingRepository.saveMessagingSettings(input);
  },

  pingPresence() {
    if (!isSupabaseBackend()) return Promise.resolve();
    return supabaseMessagingRepository.pingPresence();
  },

  subscribeToConversation(
    params: Parameters<
      typeof supabaseMessagingRepository.subscribeToConversation
    >[0],
  ) {
    if (!isSupabaseBackend()) {
      return { sendTyping: () => {}, cleanup: () => {} };
    }
    return supabaseMessagingRepository.subscribeToConversation(params);
  },

  subscribeToUserInbox(userId: string, onEvent: () => void) {
    if (!isSupabaseBackend()) return () => {};
    return supabaseMessagingRepository.subscribeToUserInbox(userId, onEvent);
  },

  async fetchWingmateSuggestions(input: {
    mode: WingmateMode;
    peerName?: string;
    sharedInterests?: string[];
    sharedPrompt?: { question: string; answer: string } | null;
    consentToContext: boolean;
    selectedSnippets?: string[];
  }): Promise<WingmateSuggestionResponse> {
    const res = await fetch("/api/wingmate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error ?? "Wingmate could not generate suggestions.");
    }
    return (await res.json()) as WingmateSuggestionResponse;
  },
};

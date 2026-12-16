import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { getInitials } from "@/lib/utilities/formatters";
import { hydrateCandidateCard } from "@/repositories/dating/supabase-dating.repository";
import type {
  ChatConversationItem,
  ChatMessageItem,
  ConversationFilter,
  ConversationThreadMeta,
  DatingCandidateCard,
  MessageReactionSummary,
  MessageRequestItem,
  MessageRequestsOverview,
  MessagingPrivacySettings,
  ReportReasonType,
} from "@/types";

type JsonRecord = Record<string, unknown>;

function asRecord(val: unknown): JsonRecord {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as JsonRecord;
  }
  return {};
}

function mapReactionArray(raw: unknown): MessageReactionSummary[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): MessageReactionSummary | null => {
      const r = asRecord(item);
      if (typeof r.reaction !== "string") return null;
      return {
        reaction: r.reaction,
        count: typeof r.count === "number" ? r.count : 1,
        viewerReacted: Boolean(r.viewerReacted),
      };
    })
    .filter((x): x is MessageReactionSummary => x !== null);
}

function mapChatMessage(raw: unknown): ChatMessageItem | null {
  const m = asRecord(raw);
  if (typeof m.id !== "string" || typeof m.conversationId !== "string") {
    return null;
  }
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: typeof m.senderId === "string" ? m.senderId : null,
    messageType:
      m.messageType === "sticker" || m.messageType === "system"
        ? m.messageType
        : "text",
    content: typeof m.content === "string" ? m.content : "",
    replyToMessageId:
      typeof m.replyToMessageId === "string" ? m.replyToMessageId : null,
    replySnippet:
      typeof m.replySnippet === "string" ? m.replySnippet : null,
    createdAt:
      typeof m.createdAt === "string" ? m.createdAt : new Date().toISOString(),
    editedAt: typeof m.editedAt === "string" ? m.editedAt : null,
    deletedAt: typeof m.deletedAt === "string" ? m.deletedAt : null,
    reactions: mapReactionArray(m.reactions),
  };
}

export class SupabaseMessagingRepository {
  async createOrGetMatchConversation(matchId: string): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc(
      "create_or_get_match_conversation",
      { p_match_id: matchId },
    );
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    if (typeof obj.conversationId !== "string") {
      throw new Error("Could not open conversation.");
    }
    return obj.conversationId;
  }

  async sendMessageRequest(
    receiverId: string,
    initialMessage: string,
  ): Promise<{
    alreadyConnected: boolean;
    conversationId?: string;
    requestId?: string;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("send_message_request", {
      p_receiver_id: receiverId,
      p_initial_message: initialMessage,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return {
      alreadyConnected: Boolean(obj.alreadyConnected),
      conversationId:
        typeof obj.conversationId === "string" ? obj.conversationId : undefined,
      requestId: typeof obj.requestId === "string" ? obj.requestId : undefined,
    };
  }

  async respondToMessageRequest(
    requestId: string,
    decision: "accept" | "decline" | "cancel",
  ): Promise<{ status: string; conversationId?: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("respond_to_message_request", {
      p_request_id: requestId,
      p_decision: decision,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return {
      status: typeof obj.status === "string" ? obj.status : decision,
      conversationId:
        typeof obj.conversationId === "string" ? obj.conversationId : undefined,
    };
  }

  async getMessageRequestsOverview(): Promise<MessageRequestsOverview> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_message_requests_overview");
    if (error) throw new Error(error.message);
    const obj = asRecord(data);

    const mapReqList = (rawList: unknown): MessageRequestItem[] => {
      if (!Array.isArray(rawList)) return [];
      return rawList
        .map((item): MessageRequestItem | null => {
          const r = asRecord(item);
          const peer = asRecord(r.peer);
          if (
            typeof r.requestId !== "string" ||
            typeof peer.userId !== "string"
          ) {
            return null;
          }
          const displayName =
            typeof peer.displayName === "string"
              ? peer.displayName
              : "VYBE Member";
          return {
            requestId: r.requestId,
            status: (typeof r.status === "string"
              ? r.status
              : "pending") as MessageRequestItem["status"],
            initialMessage:
              typeof r.initialMessage === "string" ? r.initialMessage : "",
            conversationId:
              typeof r.conversationId === "string" ? r.conversationId : null,
            createdAt:
              typeof r.createdAt === "string"
                ? r.createdAt
                : new Date().toISOString(),
            respondedAt:
              typeof r.respondedAt === "string" ? r.respondedAt : null,
            isIncoming: Boolean(r.isIncoming),
            peer: {
              userId: peer.userId,
              username:
                typeof peer.username === "string" ? peer.username : "student",
              displayName,
              avatarPath:
                typeof peer.avatarPath === "string" ? peer.avatarPath : null,
              initials: getInitials(displayName),
              collegeName:
                typeof peer.collegeName === "string" ? peer.collegeName : null,
            },
          };
        })
        .filter((x): x is MessageRequestItem => x !== null);
    };

    return {
      incoming: mapReqList(obj.incoming),
      sent: mapReqList(obj.sent),
      accepted: mapReqList(obj.accepted),
      declined: mapReqList(obj.declined),
    };
  }

  async listConversations(
    filter: ConversationFilter = "all",
    search = "",
  ): Promise<ChatConversationItem[]> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("list_my_conversations", {
      p_filter: filter,
      p_search: search.trim() || undefined,
    });
    if (error) throw new Error(error.message);
    if (!Array.isArray(data)) return [];

    return data
      .map((item): ChatConversationItem | null => {
        const c = asRecord(item);
        const peer = asRecord(c.peer);
        if (
          typeof c.conversationId !== "string" ||
          typeof peer.userId !== "string"
        ) {
          return null;
        }
        const displayName =
          typeof peer.displayName === "string"
            ? peer.displayName
            : "VYBE Member";
        return {
          conversationId: c.conversationId,
          conversationType: c.conversationType === "request" ? "request" : "match",
          matchId: typeof c.matchId === "string" ? c.matchId : null,
          status:
            c.status === "closed" || c.status === "blocked"
              ? c.status
              : "active",
          lastMessageAt:
            typeof c.lastMessageAt === "string"
              ? c.lastMessageAt
              : new Date().toISOString(),
          lastMessagePreview:
            typeof c.lastMessagePreview === "string"
              ? c.lastMessagePreview
              : null,
          unreadCount: typeof c.unreadCount === "number" ? c.unreadCount : 0,
          isMuted: Boolean(c.isMuted),
          isArchived: Boolean(c.isArchived),
          peer: {
            userId: peer.userId,
            username:
              typeof peer.username === "string" ? peer.username : "student",
            displayName,
            avatarPath:
              typeof peer.avatarPath === "string" ? peer.avatarPath : null,
            initials: getInitials(displayName),
            collegeName:
              typeof peer.collegeName === "string" ? peer.collegeName : null,
            onlineVisibilityAllowed: Boolean(peer.onlineVisibilityAllowed),
            lastActiveAt:
              typeof peer.lastActiveAt === "string" ? peer.lastActiveAt : null,
          },
        };
      })
      .filter((x): x is ChatConversationItem => x !== null);
  }

  async getConversationThread(params: {
    conversationId: string;
    limit?: number;
    cursorCreatedAt?: string | null;
    search?: string;
  }): Promise<{
    meta: ConversationThreadMeta;
    peerProfile: DatingCandidateCard | null;
    messages: ChatMessageItem[];
    hasMore: boolean;
    nextCursor: string | null;
  }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("get_conversation_thread", {
      p_conversation_id: params.conversationId,
      p_limit: params.limit ?? 35,
      p_cursor_created_at: params.cursorCreatedAt ?? undefined,
      p_search: params.search?.trim() || undefined,
    });
    if (error) throw new Error(error.message);

    const obj = asRecord(data);
    const conv = asRecord(obj.conversation);
    const peerProfile = obj.peerProfile
      ? await hydrateCandidateCard(obj.peerProfile)
      : null;

    const desc = Array.isArray(obj.messagesDesc) ? obj.messagesDesc : [];
    const mapped = desc
      .map((item) => mapChatMessage(item))
      .filter((m): m is ChatMessageItem => m !== null)
      .reverse();

    return {
      meta: {
        conversationId:
          typeof conv.conversationId === "string"
            ? conv.conversationId
            : params.conversationId,
        conversationType:
          conv.conversationType === "request" ? "request" : "match",
        matchId: typeof conv.matchId === "string" ? conv.matchId : null,
        status:
          conv.status === "closed" || conv.status === "blocked"
            ? conv.status
            : "active",
        isMuted: Boolean(conv.isMuted),
        isArchived: Boolean(conv.isArchived),
        myLastReadAt:
          typeof conv.myLastReadAt === "string" ? conv.myLastReadAt : null,
        partnerReadReceiptsAllowed: Boolean(conv.partnerReadReceiptsAllowed),
        partnerLastReadAt:
          typeof conv.partnerLastReadAt === "string"
            ? conv.partnerLastReadAt
            : null,
        partnerLastReadMessageId:
          typeof conv.partnerLastReadMessageId === "string"
            ? conv.partnerLastReadMessageId
            : null,
        partnerOnlineAllowed: Boolean(conv.partnerOnlineAllowed),
        partnerLastActiveAt:
          typeof conv.partnerLastActiveAt === "string"
            ? conv.partnerLastActiveAt
            : null,
      },
      peerProfile,
      messages: mapped,
      hasMore: Boolean(obj.hasMore),
      nextCursor: typeof obj.nextCursor === "string" ? obj.nextCursor : null,
    };
  }

  async sendMessage(input: {
    conversationId: string;
    content: string;
    messageType: "text" | "sticker";
    replyToMessageId?: string | null;
    clientNonce: string;
  }): Promise<ChatMessageItem> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("send_chat_message", {
      p_conversation_id: input.conversationId,
      p_content: input.content,
      p_message_type: input.messageType,
      p_reply_to_message_id: input.replyToMessageId ?? undefined,
      p_client_nonce: input.clientNonce,
    });
    if (error) throw new Error(error.message);

    const mapped = mapChatMessage(data);
    if (!mapped) throw new Error("Failed to send message.");
    return mapped;
  }

  async editMessage(
    messageId: string,
    content: string,
  ): Promise<{ id: string; content: string; editedAt: string }> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("edit_chat_message", {
      p_message_id: messageId,
      p_content: content,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return {
      id: typeof obj.id === "string" ? obj.id : messageId,
      content: typeof obj.content === "string" ? obj.content : content,
      editedAt:
        typeof obj.editedAt === "string"
          ? obj.editedAt
          : new Date().toISOString(),
    };
  }

  async deleteMessage(messageId: string): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("delete_chat_message", {
      p_message_id: messageId,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return typeof obj.deletedAt === "string"
      ? obj.deletedAt
      : new Date().toISOString();
  }

  async toggleReaction(messageId: string, reaction: string) {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("toggle_message_reaction", {
      p_message_id: messageId,
      p_reaction: reaction,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return { added: Boolean(obj.added) };
  }

  async markConversationRead(conversationId: string, messageId?: string) {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("mark_conversation_read", {
      p_conversation_id: conversationId,
      p_message_id: messageId ?? undefined,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return {
      lastReadAt:
        typeof obj.lastReadAt === "string"
          ? obj.lastReadAt
          : new Date().toISOString(),
    };
  }

  async updateMemberState(
    conversationId: string,
    patch: {
      isMuted?: boolean;
      isArchived?: boolean;
      softDelete?: boolean;
    },
  ) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("update_conversation_member_state", {
      p_conversation_id: conversationId,
      p_is_muted: patch.isMuted ?? undefined,
      p_is_archived: patch.isArchived ?? undefined,
      p_soft_delete: Boolean(patch.softDelete),
    });
    if (error) throw new Error(error.message);
  }

  async reportMessage(
    messageId: string,
    reason: ReportReasonType,
    description = "",
  ) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.rpc("report_chat_message", {
      p_message_id: messageId,
      p_reason: reason,
      p_description: description,
    });
    if (error) throw new Error(error.message);
  }

  async getMessagingSettings(
    userId: string,
  ): Promise<MessagingPrivacySettings> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("user_messaging_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw new Error(error.message);

    const row =
      data as Database["public"]["Tables"]["user_messaging_settings"]["Row"] | null;
    return {
      userId,
      allowMessageRequests: row?.allow_message_requests ?? true,
      readReceiptsEnabled: row?.read_receipts_enabled ?? true,
      showOnlinePresence: row?.show_online_presence ?? true,
      updatedAt: row?.updated_at ?? new Date().toISOString(),
    };
  }

  async saveMessagingSettings(input: {
    allowMessageRequests: boolean;
    readReceiptsEnabled: boolean;
    showOnlinePresence: boolean;
  }): Promise<MessagingPrivacySettings> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("sync_messaging_settings", {
      p_allow_message_requests: input.allowMessageRequests,
      p_read_receipts_enabled: input.readReceiptsEnabled,
      p_show_online_presence: input.showOnlinePresence,
    });
    if (error) throw new Error(error.message);
    const obj = asRecord(data);
    return {
      userId: typeof obj.userId === "string" ? obj.userId : "",
      allowMessageRequests: Boolean(obj.allowMessageRequests),
      readReceiptsEnabled: Boolean(obj.readReceiptsEnabled),
      showOnlinePresence: Boolean(obj.showOnlinePresence),
      updatedAt:
        typeof obj.updatedAt === "string"
          ? obj.updatedAt
          : new Date().toISOString(),
    };
  }

  async pingPresence(): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    await supabase.rpc("ping_online_presence");
  }

  subscribeToConversation(params: {
    conversationId: string;
    userId: string;
    presenceEnabled: boolean;
    onMessageEvent: (msg: ChatMessageItem, op: string) => void;
    onReactionEvent: (payload: {
      messageId: string;
      userId: string;
      reaction: string;
      op: "INSERT" | "DELETE";
    }) => void;
    onReadReceipt: (payload: {
      userId: string;
      lastReadAt: string;
      lastReadMessageId: string | null;
    }) => void;
    onTyping: (payload: { userId: string; isTyping: boolean }) => void;
    onPresenceChange: (onlineUserIds: string[]) => void;
  }): {
    sendTyping: (isTyping: boolean) => void;
    cleanup: () => void;
  } {
    const supabase = createSupabaseBrowserClient();
    const channel: RealtimeChannel = supabase.channel(
      `conversation:${params.conversationId}`,
      {
        config: {
          private: true,
          presence: { key: params.userId },
        },
      },
    );

    channel
      .on("broadcast", { event: "message_change" }, ({ payload }) => {
        const p = asRecord(payload);
        const mapped = mapChatMessage(p.message);
        if (mapped) {
          params.onMessageEvent(
            mapped,
            typeof p.op === "string" ? p.op : "INSERT",
          );
        }
      })
      .on("broadcast", { event: "reaction_change" }, ({ payload }) => {
        const p = asRecord(payload);
        if (
          typeof p.messageId === "string" &&
          typeof p.userId === "string" &&
          typeof p.reaction === "string"
        ) {
          params.onReactionEvent({
            messageId: p.messageId,
            userId: p.userId,
            reaction: p.reaction,
            op: p.op === "DELETE" ? "DELETE" : "INSERT",
          });
        }
      })
      .on("broadcast", { event: "read_receipt" }, ({ payload }) => {
        const p = asRecord(payload);
        if (
          typeof p.userId === "string" &&
          typeof p.lastReadAt === "string"
        ) {
          params.onReadReceipt({
            userId: p.userId,
            lastReadAt: p.lastReadAt,
            lastReadMessageId:
              typeof p.lastReadMessageId === "string"
                ? p.lastReadMessageId
                : null,
          });
        }
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const p = asRecord(payload);
        if (typeof p.userId === "string") {
          params.onTyping({
            userId: p.userId,
            isTyping: Boolean(p.isTyping),
          });
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        params.onPresenceChange(Object.keys(state));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && params.presenceEnabled) {
          void channel.track({
            userId: params.userId,
            online: true,
            at: new Date().toISOString(),
          });
        }
      });

    return {
      sendTyping(isTyping: boolean) {
        void channel.send({
          type: "broadcast",
          event: "typing",
          payload: { userId: params.userId, isTyping },
        });
      },
      cleanup() {
        void channel.untrack().catch(() => {});
        void supabase.removeChannel(channel);
      },
    };
  }

  subscribeToUserInbox(
    userId: string,
    onEvent: () => void,
  ): () => void {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`user:${userId}`, {
        config: { private: true },
      })
      .on("broadcast", { event: "inbox_update" }, () => {
        onEvent();
      })
      .on("broadcast", { event: "request_change" }, () => {
        onEvent();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }
}

export const supabaseMessagingRepository = new SupabaseMessagingRepository();

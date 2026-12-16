export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAtLabel: string;
  isRead: boolean;
}

export interface ConversationPreview {
  id: string;
  participantId: string;
  participantName: string;
  participantHandle: string;
  participantAvatarUrl: string;
  participantInitials: string;
  participantMajor: string;
  isOnline: boolean;
  lastMessage: string;
  lastActivityLabel: string;
  unreadCount: number;
}

export type ChatMessageType = "text" | "sticker" | "system";
export type ConversationFilter = "all" | "unread" | "archived";
export type ChatDeliveryState = "sending" | "sent" | "delivered" | "seen" | "failed";

export interface MessageReactionSummary {
  reaction: string;
  count: number;
  viewerReacted: boolean;
}

export interface ChatPeerPreview {
  userId: string;
  username: string;
  displayName: string;
  avatarPath?: string | null;
  initials: string;
  collegeName?: string | null;
  onlineVisibilityAllowed: boolean;
  lastActiveAt?: string | null;
}

export interface ChatConversationItem {
  conversationId: string;
  conversationType: "match" | "request";
  matchId: string | null;
  status: "active" | "closed" | "blocked";
  lastMessageAt: string;
  lastMessagePreview: string | null;
  unreadCount: number;
  isMuted: boolean;
  isArchived: boolean;
  peer: ChatPeerPreview;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderId: string | null;
  messageType: ChatMessageType;
  content: string;
  replyToMessageId: string | null;
  replySnippet?: string | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  reactions: MessageReactionSummary[];
  optimisticState?: ChatDeliveryState;
  clientNonce?: string;
}

export interface ConversationThreadMeta {
  conversationId: string;
  conversationType: "match" | "request";
  matchId: string | null;
  status: "active" | "closed" | "blocked";
  isMuted: boolean;
  isArchived: boolean;
  myLastReadAt: string | null;
  partnerReadReceiptsAllowed: boolean;
  partnerLastReadAt: string | null;
  partnerLastReadMessageId: string | null;
  partnerOnlineAllowed: boolean;
  partnerLastActiveAt: string | null;
}

export interface MessageRequestPeer {
  userId: string;
  username: string;
  displayName: string;
  avatarPath?: string | null;
  initials: string;
  collegeName?: string | null;
}

export interface MessageRequestItem {
  requestId: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  initialMessage: string;
  conversationId: string | null;
  createdAt: string;
  respondedAt: string | null;
  isIncoming: boolean;
  peer: MessageRequestPeer;
}

export interface MessageRequestsOverview {
  incoming: MessageRequestItem[];
  sent: MessageRequestItem[];
  accepted: MessageRequestItem[];
  declined: MessageRequestItem[];
}

export interface MessagingPrivacySettings {
  userId: string;
  allowMessageRequests: boolean;
  readReceiptsEnabled: boolean;
  showOnlinePresence: boolean;
  updatedAt: string;
}

export type WingmateMode =
  | "starter"
  | "funny"
  | "flirty"
  | "thoughtful"
  | "topics"
  | "continue";

export interface WingmateSuggestionItem {
  id: string;
  text: string;
  toneLabel: string;
}

export interface WingmateSuggestionResponse {
  providerMode: "demo";
  label: string;
  mode: WingmateMode;
  usedSelectedContext: boolean;
  suggestions: WingmateSuggestionItem[];
}

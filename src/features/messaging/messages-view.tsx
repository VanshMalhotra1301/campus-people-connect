"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  BellOff,
  Flag,
  Heart,
  Inbox,
  Info,
  MessageCircle,
  Search,
  Send,
  Settings,
  ShieldBan,
  Smile,
  Sparkles,
  Trash2,
  User,
  WandSparkles,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { EmojiStickerPopover } from "@/features/messaging/emoji-sticker-popover";
import { MessageBubble } from "@/features/messaging/message-bubble";
import { MessageReportDialog } from "@/features/messaging/message-report-dialog";
import { WingmatePanel } from "@/features/messaging/wingmate-panel";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import {
  MAX_CHAT_MESSAGE_LENGTH,
  sendMessageSchema,
} from "@/lib/validation/messaging";
import { useAuth } from "@/providers/auth-provider";
import { messagingService } from "@/services/messaging/messaging.service";
import type {
  ChatConversationItem,
  ChatMessageItem,
  ConversationFilter,
  ConversationThreadMeta,
  DatingCandidateCard,
  MessagingPrivacySettings,
} from "@/types";

function formatDateHeading(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatConversationTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

interface MessagesViewProps {
  activeConversationId?: string | null;
}

export function MessagesView({
  activeConversationId = null,
}: MessagesViewProps) {
  const router = useRouter();
  const { account, profile } = useAuth();
  const { toast } = useToast();

  const userId = account?.id ?? null;

  const [filter, setFilter] = React.useState<ConversationFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [conversations, setConversations] = React.useState<
    ChatConversationItem[]
  >([]);
  const [msgSettings, setMsgSettings] =
    React.useState<MessagingPrivacySettings | null>(null);

  const reloadConversations = React.useCallback(async () => {
    try {
      const list = await messagingService.listConversations(filter, searchQuery);
      setConversations(list);
    } catch {
      // Keep existing list cleanly on transient network blip
    } finally {
      setLoadingList(false);
    }
  }, [filter, searchQuery]);

  const reloadConversationsRef = React.useRef(reloadConversations);
  React.useEffect(() => {
    reloadConversationsRef.current = reloadConversations;
  }, [reloadConversations]);

  React.useEffect(() => {
    let active = true;
    messagingService
      .listConversations(filter, searchQuery)
      .then((list) => {
        if (!active) return;
        setConversations(list);
        setLoadingList(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [filter, searchQuery]);

  React.useEffect(() => {
    if (!userId) return;
    let active = true;
    messagingService
      .getMessagingSettings(userId)
      .then((cfg) => {
        if (active) setMsgSettings(cfg);
      })
      .catch(() => {});

    void messagingService.pingPresence().catch(() => {});
    const unsubInbox = messagingService.subscribeToUserInbox(userId, () => {
      void reloadConversationsRef.current();
    });
    return () => {
      active = false;
      unsubInbox();
    };
  }, [userId]);

  return (
    <div className="grid min-h-[76vh] gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
      {/* Left Conversation Inbox Sidebar */}
      <Card
        className={cn(
          "flex flex-col overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85",
          activeConversationId ? "hidden lg:flex" : "flex",
        )}
      >
        <div className="space-y-3 border-b border-[var(--border-subtle)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Messages
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Text-first private realtime chats
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <IconButton
                label="Message requests"
                variant="romantic"
                size="sm"
                onClick={() => router.push(SITE_CONFIG.routes.messageRequests)}
              >
                <Inbox className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                label="Messaging privacy settings"
                variant="subtle"
                size="sm"
                onClick={() => router.push(SITE_CONFIG.routes.messagingSettings)}
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          </div>

          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            className="h-9 text-xs"
          />

          <div className="flex gap-1.5">
            {(
              [
                { id: "all" as const, label: "All Chats" },
                { id: "unread" as const, label: "Unread" },
                { id: "archived" as const, label: "Archived" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                  filter === tab.id
                    ? "bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 vybe-scroll">
          {loadingList ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="space-y-3 p-4 text-center">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                No {filter === "all" ? "" : filter} conversations yet
              </p>
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Start chatting with a mutual match in Matches or review Message
                Requests.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Button variant="romantic" size="sm" asChild>
                  <Link href={SITE_CONFIG.routes.matches}>Open Matches</Link>
                </Button>
                <Button variant="secondary" size="sm" asChild>
                  <Link href={SITE_CONFIG.routes.messageRequests}>
                    Message Requests
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => {
                const isSelected = conv.conversationId === activeConversationId;
                return (
                  <Link
                    key={conv.conversationId}
                    href={`${SITE_CONFIG.routes.messages}/${conv.conversationId}`}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl p-3 transition-colors",
                      isSelected
                        ? "border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75"
                        : "hover:bg-[var(--bg-surface)]",
                    )}
                  >
                    <Avatar
                      src={conv.peer.avatarPath}
                      alt={conv.peer.displayName}
                      initials={conv.peer.initials}
                      size="md"
                      isOnline={conv.peer.onlineVisibilityAllowed && isSelected}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {conv.peer.displayName}
                        </span>
                        <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                          {formatConversationTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {conv.lastMessagePreview || "New connection"}
                        </p>
                        {conv.unreadCount > 0 ? (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-rose)] px-1.5 text-[10px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border-subtle)] p-3 text-[11px] text-[var(--text-muted)]">
          Signed in as @{profile?.username ?? "student"} •{" "}
          <button
            type="button"
            onClick={() => toast({ title: "Subscribed cleanly to user inbox" })}
            className="hidden"
          />
          <Link
            href={SITE_CONFIG.routes.messageRequests}
            className="font-medium text-[var(--accent-rose)] hover:underline"
          >
            Manage Requests →
          </Link>
        </div>
      </Card>

      {/* Center + Optional Right Detail Pane */}
      <div
        className={cn(
          "min-w-0",
          !activeConversationId ? "hidden lg:block" : "block",
        )}
      >
        {activeConversationId && userId ? (
          <ActiveConversationPane
            key={activeConversationId}
            conversationId={activeConversationId}
            userId={userId}
            messagingSettings={msgSettings}
            onInboxMutated={() => void reloadConversations()}
          />
        ) : (
          <EmptyState
            icon={MessageCircle}
            badgeLabel="VYBE Private Chat"
            title="Select a conversation or message a mutual match"
            description="Send real-time text, emojis, reactions, and locally bundled SVG stickers cleanly without any file attachments."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link href={SITE_CONFIG.routes.matches}>
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    <span>Message a Match</span>
                  </Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link href={SITE_CONFIG.routes.messageRequests}>
                    <Inbox className="h-4 w-4" aria-hidden="true" />
                    <span>Message Requests</span>
                  </Link>
                </Button>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}

interface ActiveConversationPaneProps {
  conversationId: string;
  userId: string;
  messagingSettings: MessagingPrivacySettings | null;
  onInboxMutated: () => void;
}

function ActiveConversationPane({
  conversationId,
  userId,
  messagingSettings,
  onInboxMutated,
}: ActiveConversationPaneProps) {
  const router = useRouter();
  const { toggleBlockUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [meta, setMeta] = React.useState<ConversationThreadMeta | null>(null);
  const [peerProfile, setPeerProfile] =
    React.useState<DatingCandidateCard | null>(null);
  const [messages, setMessages] = React.useState<ChatMessageItem[]>([]);
  const [hasMore, setHasMore] = React.useState(false);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = React.useState(false);

  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [replyTarget, setReplyTarget] = React.useState<ChatMessageItem | null>(
    null,
  );
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [wingmateOpen, setWingmateOpen] = React.useState(false);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [threadSearch, setThreadSearch] = React.useState("");

  const [peerTyping, setPeerTyping] = React.useState(false);
  const [onlineUserIds, setOnlineUserIds] = React.useState<string[]>([]);
  const [showScrollBottom, setShowScrollBottom] = React.useState(false);
  const [reportTarget, setReportTarget] =
    React.useState<ChatMessageItem | null>(null);

  const listContainerRef = React.useRef<HTMLDivElement | null>(null);
  const typingTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const peerTypingResetRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const sendTypingFnRef = React.useRef<(isTyping: boolean) => void>(() => {});
  const onInboxMutatedRef = React.useRef(onInboxMutated);
  React.useEffect(() => {
    onInboxMutatedRef.current = onInboxMutated;
  }, [onInboxMutated]);

  const scrollToBottom = React.useCallback(() => {
    const el = listContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  // Load initial thread via async .then() inside useEffect (clean under React 19 lint)
  React.useEffect(() => {
    let active = true;
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    messagingService
      .getThread({
        conversationId,
        limit: 35,
        search: threadSearch,
      })
      .then((res) => {
        if (!active) return;
        setMeta(res.meta);
        setPeerProfile(res.peerProfile);
        setMessages(res.messages);
        setHasMore(res.hasMore);
        setNextCursor(res.nextCursor);
        setLoading(false);
        scrollTimer = setTimeout(scrollToBottom, 50);

        const latest = res.messages[res.messages.length - 1];
        if (latest) {
          void messagingService
            .markRead(conversationId, latest.id)
            .then(() => onInboxMutatedRef.current())
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Could not load conversation.",
        );
        setLoading(false);
      });

    return () => {
      active = false;
      if (scrollTimer) clearTimeout(scrollTimer);
    };
  }, [conversationId, threadSearch, scrollToBottom]);

  // Private Realtime Channel Subscription (Messages, Reactions, Read Receipts, Typing Broadcast, Presence)
  React.useEffect(() => {
    let incomingScrollTimer: ReturnType<typeof setTimeout> | null = null;
    const sub = messagingService.subscribeToConversation({
      conversationId,
      userId,
      presenceEnabled: messagingSettings?.showOnlinePresence ?? true,
      onMessageEvent(incoming) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === incoming.id);
          if (exists) {
            return prev.map((m) =>
              m.id === incoming.id
                ? {
                    ...m,
                    content: incoming.content,
                    editedAt: incoming.editedAt,
                    deletedAt: incoming.deletedAt,
                    optimisticState: "delivered",
                  }
                : m,
            );
          }

          if (incoming.senderId === userId) {
            const pendingIdx = prev.findIndex(
              (m) =>
                m.id.startsWith("optimistic-") &&
                m.senderId === userId &&
                m.content === incoming.content &&
                m.messageType === incoming.messageType,
            );
            if (pendingIdx !== -1) {
              return prev.map((m, idx) =>
                idx === pendingIdx
                  ? { ...incoming, optimisticState: "delivered" }
                  : m,
              );
            }
          }

          return [...prev, incoming];
        });

        if (incoming.senderId && incoming.senderId !== userId) {
          void messagingService
            .markRead(conversationId, incoming.id)
            .then(() => onInboxMutatedRef.current())
            .catch(() => {});
          setPeerTyping(false);
        } else {
          onInboxMutatedRef.current();
        }
        incomingScrollTimer = setTimeout(scrollToBottom, 40);
      },
      onReactionEvent({ messageId, userId: actorId, reaction, op }) {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== messageId) return m;
            const map = new Map(
              m.reactions.map((r) => [r.reaction, { ...r }]),
            );
            const curr = map.get(reaction);
            if (op === "INSERT") {
              if (curr) {
                if (actorId === userId && curr.viewerReacted) {
                  return m;
                }
                curr.count += 1;
                if (actorId === userId) curr.viewerReacted = true;
              } else {
                map.set(reaction, {
                  reaction,
                  count: 1,
                  viewerReacted: actorId === userId,
                });
              }
            } else if (curr) {
              curr.count -= 1;
              if (actorId === userId) curr.viewerReacted = false;
              if (curr.count <= 0) map.delete(reaction);
            }
            return { ...m, reactions: Array.from(map.values()) };
          }),
        );
      },
      onReadReceipt({ userId: readerId, lastReadAt, lastReadMessageId }) {
        if (readerId === userId) return;
        setMeta((prev) =>
          prev
            ? {
                ...prev,
                partnerLastReadAt: lastReadAt,
                partnerLastReadMessageId: lastReadMessageId,
              }
            : prev,
        );
      },
      onTyping({ userId: typerId, isTyping }) {
        if (typerId === userId) return;
        setPeerTyping(isTyping);
        if (peerTypingResetRef.current) clearTimeout(peerTypingResetRef.current);
        if (isTyping) {
          peerTypingResetRef.current = setTimeout(() => {
            setPeerTyping(false);
          }, 3400);
        }
      },
      onPresenceChange(ids) {
        setOnlineUserIds(ids);
      },
    });

    sendTypingFnRef.current = sub.sendTyping;

    return () => {
      if (incomingScrollTimer) clearTimeout(incomingScrollTimer);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (peerTypingResetRef.current) clearTimeout(peerTypingResetRef.current);
      sub.sendTyping(false);
      sub.cleanup();
    };
  }, [
    conversationId,
    userId,
    messagingSettings?.showOnlinePresence,
    scrollToBottom,
  ]);

  const handleLoadOlder = async () => {
    if (!hasMore || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const older = await messagingService.getThread({
        conversationId,
        limit: 30,
        cursorCreatedAt: nextCursor,
        search: threadSearch,
      });
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.messages.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setHasMore(older.hasMore);
      setNextCursor(older.nextCursor);
    } catch (err) {
      toast({
        title: "Could not load older messages",
        description: err instanceof Error ? err.message : "Try scrolling again.",
      });
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (meta?.status !== "active") return;
    sendTypingFnRef.current(Boolean(value.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (value.trim()) {
      typingTimerRef.current = setTimeout(() => {
        sendTypingFnRef.current(false);
      }, 2200);
    }
  };

  const sendPayload = async (
    rawContent: string,
    messageType: "text" | "sticker",
    retryMsg?: ChatMessageItem,
  ) => {
    if (sending && !retryMsg) return;
    const validated = sendMessageSchema.safeParse({
      conversationId,
      messageType,
      content: rawContent,
      replyToMessageId: replyTarget?.id ?? retryMsg?.replyToMessageId ?? null,
    });
    if (!validated.success) {
      toast({
        title: "Check message",
        description: validated.error.issues[0]?.message ?? "Enter text first.",
        tone: "default",
      });
      return;
    }

    const nonce =
      retryMsg?.clientNonce ??
      `vybe-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const tempId = retryMsg?.id ?? `optimistic-${nonce}`;

    const optimistic: ChatMessageItem = {
      id: tempId,
      conversationId,
      senderId: userId,
      messageType,
      content: validated.data.content,
      replyToMessageId: validated.data.replyToMessageId ?? null,
      replySnippet: replyTarget?.content ?? retryMsg?.replySnippet ?? null,
      createdAt: new Date().toISOString(),
      editedAt: null,
      deletedAt: null,
      reactions: [],
      optimisticState: "sending",
      clientNonce: nonce,
    };

    if (retryMsg) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? optimistic : m)));
    } else {
      setMessages((prev) => [...prev, optimistic]);
      if (messageType === "text") setDraft("");
      setReplyTarget(null);
      sendTypingFnRef.current(false);
    }
    setTimeout(scrollToBottom, 30);
    setSending(true);

    try {
      const persisted = await messagingService.sendMessage({
        conversationId,
        content: validated.data.content,
        messageType,
        replyToMessageId: validated.data.replyToMessageId ?? null,
        clientNonce: nonce,
      });

      setMessages((prev) => {
        // Guard against duplicate if Realtime arrived first
        const alreadyReal = prev.some((m) => m.id === persisted.id);
        if (alreadyReal) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) =>
          m.id === tempId ? { ...persisted, optimisticState: "sent" } : m,
        );
      });
      onInboxMutated();
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, optimisticState: "failed" } : m,
        ),
      );
      toast({
        title: "Message not delivered",
        description: err instanceof Error ? err.message : "Tap Retry to resend.",
        tone: "default",
      });
    } finally {
      setSending(false);
    }
  };

  const handleToggleMute = async () => {
    if (!meta) return;
    const next = !meta.isMuted;
    await messagingService.updateConversationSettings(conversationId, {
      isMuted: next,
    });
    setMeta({ ...meta, isMuted: next });
    onInboxMutated();
    toast({ title: next ? "Conversation muted" : "Conversation unmuted" });
  };

  const handleToggleArchive = async () => {
    if (!meta) return;
    const next = !meta.isArchived;
    await messagingService.updateConversationSettings(conversationId, {
      isArchived: next,
    });
    setMeta({ ...meta, isArchived: next });
    onInboxMutated();
    toast({ title: next ? "Moved to Archived" : "Restored to All Chats" });
  };

  const handleDeleteFromView = async () => {
    await messagingService.updateConversationSettings(conversationId, {
      softDelete: true,
    });
    onInboxMutated();
    toast({ title: "Conversation removed from your inbox" });
    router.push(SITE_CONFIG.routes.messages);
  };

  const handleBlockPeer = async () => {
    if (!peerProfile) return;
    await toggleBlockUser(peerProfile.userId);
    onInboxMutated();
    toast({
      title: `Blocked @${peerProfile.username}`,
      description: "Chat closed and future contact blocked.",
    });
    router.push(SITE_CONFIG.routes.messages);
  };

  const peerIsOnline =
    Boolean(meta?.partnerOnlineAllowed) &&
    Boolean(peerProfile?.userId && onlineUserIds.includes(peerProfile.userId));

  const recentNonSensitiveTexts = messages
    .filter((m) => m.messageType === "text" && !m.deletedAt)
    .slice(-4)
    .map((m) => m.content);

  if (loading) {
    return <Skeleton className="h-[76vh] w-full rounded-3xl" />;
  }

  if (errorMsg || !meta) {
    return (
      <EmptyState
        icon={MessageCircle}
        title="Conversation unavailable"
        description={errorMsg ?? "You do not have access to this chat."}
        action={
          <Button asChild>
            <Link href={SITE_CONFIG.routes.messages}>Return to Inbox</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div
      className={cn(
        "grid gap-4",
        detailsOpen ? "xl:grid-cols-[minmax(0,1fr)_290px]" : "grid-cols-1",
      )}
    >
      {/* Main Active Chat Surface */}
      <Card className="flex h-[78vh] min-h-[540px] flex-col overflow-hidden border-[var(--border-romantic)]/70 bg-[var(--bg-elevated)]/90">
        {/* Chat Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconButton
              label="Back to inbox"
              variant="ghost"
              size="sm"
              onClick={() => router.push(SITE_CONFIG.routes.messages)}
              className="lg:hidden"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </IconButton>

            {peerProfile ? (
              <Link
                href={`${SITE_CONFIG.routes.discoverProfile}/${peerProfile.username}`}
                className="flex min-w-0 items-center gap-2.5"
              >
                <Avatar
                  src={peerProfile.avatarPath}
                  alt={peerProfile.displayName}
                  initials={peerProfile.initials}
                  size="sm"
                  isOnline={peerIsOnline}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {peerProfile.displayName}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {peerTyping
                      ? `${peerProfile.displayName} is typing...`
                      : peerIsOnline
                        ? "Online now"
                        : meta.partnerOnlineAllowed && meta.partnerLastActiveAt
                          ? `Last active ${formatConversationTime(meta.partnerLastActiveAt)}`
                          : `@${peerProfile.username}`}
                  </p>
                </div>
              </Link>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant={wingmateOpen ? "romantic" : "secondary"}
              size="sm"
              onClick={() => setWingmateOpen((prev) => !prev)}
            >
              <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Wingmate</span>
            </Button>

            <IconButton
              label="Search messages in chat"
              variant={searchOpen ? "romantic" : "subtle"}
              size="sm"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </IconButton>

            <IconButton
              label="Conversation info & settings"
              variant={detailsOpen ? "romantic" : "subtle"}
              size="sm"
              onClick={() => setDetailsOpen((prev) => !prev)}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        </header>

        {/* Optional In-Conversation Search Bar */}
        {searchOpen ? (
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
            <Input
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              placeholder="Search text inside this chat..."
              className="h-8 text-xs"
            />
            {threadSearch ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setThreadSearch("")}
              >
                Clear
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* Optional Wingmate Drawer */}
        {wingmateOpen ? (
          <div className="border-b border-[var(--border-subtle)] p-3">
            <WingmatePanel
              peerProfile={peerProfile}
              recentTexts={recentNonSensitiveTexts}
              onInsertSuggestion={(text) => {
                setDraft(text);
                setWingmateOpen(false);
              }}
              onClose={() => setWingmateOpen(false)}
            />
          </div>
        ) : null}

        {/* Scrollable Message History */}
        <div className="relative flex-1 overflow-hidden">
          <div
            ref={listContainerRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const farFromBottom =
                el.scrollHeight - el.scrollTop - el.clientHeight > 180;
              setShowScrollBottom(farFromBottom);
            }}
            className="h-full space-y-3 overflow-y-auto px-4 py-4 vybe-scroll"
          >
            {hasMore ? (
              <div className="flex justify-center pb-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={loadingOlder}
                  onClick={() => void handleLoadOlder()}
                >
                  {loadingOlder ? "Loading older..." : "Load older messages"}
                </Button>
              </div>
            ) : null}

            {messages.map((msg, idx) => {
              const prevMsg = messages[idx - 1];
              const showDateDivider =
                !prevMsg ||
                new Date(prevMsg.createdAt).toDateString() !==
                  new Date(msg.createdAt).toDateString();

              const isMine = msg.senderId === userId;
              const isSeenByPartner = Boolean(
                isMine &&
                  meta.partnerReadReceiptsAllowed &&
                  meta.partnerLastReadAt &&
                  new Date(meta.partnerLastReadAt).getTime() >=
                    new Date(msg.createdAt).getTime(),
              );

              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider ? (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-[var(--bg-surface)] px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {formatDateHeading(msg.createdAt)}
                      </span>
                    </div>
                  ) : null}

                  <MessageBubble
                    message={msg}
                    isMine={isMine}
                    isSeenByPartner={isSeenByPartner}
                    partnerDisplayName={peerProfile?.displayName ?? "Partner"}
                    onReply={(target) => setReplyTarget(target)}
                    onCopy={(text) => {
                      if (typeof navigator !== "undefined" && navigator.clipboard) {
                        void navigator.clipboard.writeText(text);
                      }
                      toast({ title: "Copied to clipboard" });
                    }}
                    onToggleReaction={(messageId, rx) => {
                      void messagingService.toggleReaction(messageId, rx).catch((err) => {
                        toast({
                          title: "Could not react",
                          description:
                            err instanceof Error ? err.message : "Try again.",
                        });
                      });
                    }}
                    onEditSave={async (messageId, nextContent) => {
                      await messagingService.editMessage(messageId, nextContent);
                    }}
                    onDelete={async (messageId) => {
                      await messagingService.deleteMessage(messageId);
                    }}
                    onReport={(target) => setReportTarget(target)}
                    onRetryFailed={(failed) =>
                      void sendPayload(
                        failed.content,
                        failed.messageType === "sticker" ? "sticker" : "text",
                        failed,
                      )
                    }
                  />
                </React.Fragment>
              );
            })}

            {peerTyping ? (
              <div className="flex items-center gap-2 text-xs text-[var(--accent-rose)]">
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
                  <span
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-current"
                    style={{ animationDelay: "120ms" }}
                  />
                  <span
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-current"
                    style={{ animationDelay: "240ms" }}
                  />
                </span>
                <span>{peerProfile?.displayName ?? "Someone"} is typing...</span>
              </div>
            ) : null}
          </div>

          {showScrollBottom ? (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to latest message"
              className="absolute bottom-3 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-romantic)] bg-[var(--bg-elevated)] text-[var(--accent-rose)] shadow-lg"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Fixed Text & Sticker Composer */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3">
          {pickerOpen ? (
            <EmojiStickerPopover
              onSelectEmoji={(emoji) =>
                handleDraftChange(
                  `${draft}${emoji}`.slice(0, MAX_CHAT_MESSAGE_LENGTH),
                )
              }
              onSelectSticker={(token) => void sendPayload(token, "sticker")}
              onClose={() => setPickerOpen(false)}
            />
          ) : null}

          {replyTarget ? (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/45 px-3 py-1.5 text-xs">
              <span className="truncate text-[var(--text-secondary)]">
                Replying to:{" "}
                <strong className="text-[var(--text-primary)]">
                  {replyTarget.messageType === "sticker"
                    ? "Sticker"
                    : replyTarget.content}
                </strong>
              </span>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={() => setReplyTarget(null)}
                className="cursor-pointer rounded p-0.5 text-[var(--text-muted)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {meta.status !== "active" ? (
            <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-center text-xs text-[var(--text-muted)]">
              This conversation is closed or blocked. Sending new messages is
              disabled.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPayload(draft, "text");
              }}
              className="flex items-end gap-2"
            >
              <IconButton
                label="Open emojis and stickers"
                variant={pickerOpen ? "romantic" : "subtle"}
                size="md"
                onClick={() => setPickerOpen((prev) => !prev)}
              >
                <Smile className="h-4 w-4" aria-hidden="true" />
              </IconButton>

              <div className="relative flex-1">
                <Textarea
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendPayload(draft, "text");
                    }
                  }}
                  rows={1}
                  maxLength={MAX_CHAT_MESSAGE_LENGTH}
                  placeholder="Write a message (text, emojis, or pick a sticker)..."
                  aria-label="Message input"
                  className="min-h-[42px] max-h-28 resize-none py-2.5 text-sm"
                />
              </div>

              <Button
                type="submit"
                size="md"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          )}
        </div>
      </Card>

      {/* Optional Right Details & Shared Prompts Sidebar */}
      {detailsOpen && peerProfile ? (
        <Card className="flex h-fit flex-col gap-4 border-[var(--border-subtle)] p-4">
          <div className="flex items-center gap-3">
            <Avatar
              src={peerProfile.avatarPath}
              alt={peerProfile.displayName}
              initials={peerProfile.initials}
              size="lg"
              isOnline={peerIsOnline}
            />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">
                {peerProfile.displayName}
              </h2>
              <p className="truncate text-xs text-[var(--text-muted)]">
                @{peerProfile.username}
              </p>
              {peerProfile.college?.collegeName ||
              peerProfile.college?.universityName ? (
                <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                  {peerProfile.college.collegeName ||
                    peerProfile.college.universityName}
                </p>
              ) : null}
            </div>
          </div>

          {peerProfile.sharedInterests.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Shared Interests
              </p>
              <div className="flex flex-wrap gap-1">
                {peerProfile.sharedInterests.map((tag) => (
                  <Badge key={tag} variant="romantic">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {peerProfile.prompts[0] ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-lavender)]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {peerProfile.prompts[0].question}
              </p>
              <p className="mt-1 text-xs text-[var(--text-primary)]">
                &ldquo;{peerProfile.prompts[0].answer}&rdquo;
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
            <Button variant="secondary" size="sm" className="w-full" asChild>
              <Link
                href={`${SITE_CONFIG.routes.discoverProfile}/${peerProfile.username}`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Full Profile</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => void handleToggleMute()}
            >
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{meta.isMuted ? "Unmute Chat" : "Mute Chat"}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => void handleToggleArchive()}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {meta.isArchived ? "Unarchive Chat" : "Archive Chat"}
              </span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => void handleDeleteFromView()}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete From View</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => {
                const lastPeerMsg = [...messages]
                  .reverse()
                  .find((m) => m.senderId === peerProfile.userId && !m.deletedAt);
                if (lastPeerMsg) {
                  setReportTarget(lastPeerMsg);
                } else {
                  toast({
                    title: "Nothing to report yet",
                    description: "Send or receive a message first.",
                  });
                }
              }}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Report Chat</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-red-300"
              onClick={() => void handleBlockPeer()}
            >
              <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Block User</span>
            </Button>
          </div>
        </Card>
      ) : null}

      <MessageReportDialog
        message={reportTarget}
        onOpenChange={(open) => {
          if (!open) setReportTarget(null);
        }}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Heart,
  MessageCircle,
  Settings,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { notificationService } from "@/services/notifications/notification.service";
import type {
  NotificationCategory,
  NotificationCentreItem,
} from "@/types";

function renderCategoryIcon(category: NotificationCategory, type: string) {
  if (type === "new_follower" || type === "follow_request" || type === "follow_accepted") {
    return UserPlus;
  }
  if (category === "dating") return Heart;
  if (category === "messaging") return MessageCircle;
  if (category === "community") return Users;
  return Sparkles;
}

export function NotificationsCentreView() {
  const router = useRouter();
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [category, setCategory] = React.useState<"all" | NotificationCategory>("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [items, setItems] = React.useState<NotificationCentreItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);

  const currentKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${category}:${unreadOnly}:${refreshTick}`
      : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  const loadOverview = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentKey || !session) return;
    let active = true;
    notificationService
      .getCentreOverview(session.userId, category, unreadOnly)
      .then((overview) => {
        if (!active) return;
        setItems(overview.items);
        setUnreadCount(overview.unreadCount);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
        setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [category, currentKey, session, unreadOnly]);

  React.useEffect(() => {
    if (backendMode !== "supabase" || !session) return;
    return notificationService.subscribeRealtime(session.userId, () => {
      loadOverview();
    });
  }, [backendMode, loadOverview, session]);

  const handleOpenItem = async (item: NotificationCentreItem) => {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      await notificationService.markRead(item.id).catch(() => {});
    }
    router.push(item.href);
  };

  const handleMarkAllRead = async () => {
    try {
      const count = await notificationService.markAllRead(category);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      if (category === "all") setUnreadCount(0);
      else await loadOverview();
      toast({
        title: "Marked as read",
        description: `${count} notification${count === 1 ? "" : "s"} updated.`,
      });
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleDelete = async (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await notificationService.deleteNotification(id).catch(() => {});
  };

  return (
    <div className="space-y-5">
      <Card variant="romance" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="romantic">{unreadCount} unread</Badge>
              <Badge variant="default">Realtime Privacy-Safe</Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              Notification Centre
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Followers, post replies, story interactions, matches, and circle activity — without leaking sensitive details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={unreadCount === 0}
              onClick={() => void handleMarkAllRead()}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark All Read
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.notificationSettings}>
                <Settings className="h-4 w-4" aria-hidden="true" />
                Settings
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={category}
          onValueChange={(v) => setCategory(v as "all" | NotificationCategory)}
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="social">Social</TabsTrigger>
            <TabsTrigger value="dating">Dating</TabsTrigger>
            <TabsTrigger value="messaging">Messaging</TabsTrigger>
            <TabsTrigger value="community">Circles &amp; Events</TabsTrigger>
          </TabsList>
        </Tabs>

        <button
          type="button"
          onClick={() => setUnreadOnly((prev) => !prev)}
          className={cn(
            "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            unreadOnly
              ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
          )}
        >
          {unreadOnly ? "Showing Unread Only" : "Filter Unread"}
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? "No unread notifications" : "Nothing new here yet"}
          description="When someone follows you, likes or replies to a post, joins a meetup, or reveals a mutual match, it will land here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = renderCategoryIcon(item.category, item.type);
            return (
              <Card
                key={item.id}
                className={cn(
                  "flex items-center justify-between gap-3 p-4 transition-colors",
                  !item.isRead &&
                    "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/35",
                )}
              >
                <button
                  type="button"
                  onClick={() => void handleOpenItem(item)}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                >
                  {item.relatedUser ? (
                    <Avatar
                      src={item.relatedUser.avatarPath ?? undefined}
                      alt={item.relatedUser.displayName}
                      initials={getInitials(item.relatedUser.displayName)}
                      size="md"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead ? (
                        <span className="h-2 w-2 rounded-full bg-[var(--accent-rose)]" />
                      ) : null}
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <Badge variant="default">{item.category}</Badge>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatRelativeLabel(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </button>

                <IconButton
                  label="Remove notification"
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleDelete(item.id)}
                >
                  <Trash2 className="h-4 w-4 text-[var(--text-muted)]" />
                </IconButton>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

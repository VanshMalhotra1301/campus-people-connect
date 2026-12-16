"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SITE_CONFIG } from "@/config/site";
import type { NotificationItem } from "@/types";

interface NotificationsDropdownProps {
  notifications: NotificationItem[];
  onNotificationSelect?: (notification: NotificationItem) => void;
  onMarkAllRead?: () => void;
}

export function NotificationsDropdown({
  notifications,
  onNotificationSelect,
  onMarkAllRead,
}: NotificationsDropdownProps) {
  const router = useRouter();
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open notifications"
          className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)] sm:h-10 sm:w-10"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent-rose)] ring-2 ring-[var(--bg-surface)]" />
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-84 p-2">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span>VYBE Notifications</span>
          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && onMarkAllRead ? (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-[var(--accent-rose)] hover:bg-[var(--bg-burgundy-tint)]"
              >
                <CheckCheck className="h-3 w-3" aria-hidden="true" />
                Read all
              </button>
            ) : null}
            <Badge variant="romantic">{unreadCount} new</Badge>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-[var(--text-muted)]">
            You&apos;re all caught up. Followers, reactions, matches, and replies appear here.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto vybe-scroll">
            {notifications.slice(0, 8).map((notif) => (
              <DropdownMenuItem
                key={notif.id}
                onSelect={() => {
                  onNotificationSelect?.(notif);
                  router.push(notif.href);
                }}
                className="flex-col items-start gap-1 py-2.5"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    {!notif.isRead ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-rose)]" />
                    ) : null}
                    {notif.title}
                  </span>
                  <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                    {notif.createdAtLabel}
                  </span>
                </div>
                <p className="text-xs leading-snug text-[var(--text-secondary)]">
                  {notif.description}
                </p>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        <DropdownMenuSeparator />
        <div className="flex items-center justify-between px-2 py-1 text-xs">
          <Link
            href={SITE_CONFIG.routes.notifications}
            className="font-semibold text-[var(--accent-rose)] hover:underline"
          >
            Notification Centre
          </Link>
          <Link
            href={SITE_CONFIG.routes.notificationSettings}
            className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-3 w-3" aria-hidden="true" />
            Preferences
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

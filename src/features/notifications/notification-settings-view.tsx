"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { notificationService } from "@/services/notifications/notification.service";
import type { NotificationPreferenceSettings } from "@/types";

const PREF_ROWS: Array<{
  key: keyof NotificationPreferenceSettings;
  label: string;
  description: string;
}> = [
  {
    key: "likesEnabled",
    label: "Post likes & reactions",
    description: "Notify when students react to your feed posts.",
  },
  {
    key: "commentsEnabled",
    label: "Comments, replies & @mentions",
    description: "Notify on comments, threaded replies, and post mentions.",
  },
  {
    key: "followersEnabled",
    label: "New followers & follow requests",
    description: "Notify when someone follows you or requests private access.",
  },
  {
    key: "matchesEnabled",
    label: "Dating matches & reveals (18+)",
    description: "Notify on mutual matches and reveals (one-sided secret likes stay private).",
  },
  {
    key: "messagesEnabled",
    label: "Messages & message requests",
    description: "Privacy-safe message alerts without exposing DM body content.",
  },
  {
    key: "storiesEnabled",
    label: "Story reactions & replies",
    description: "Notify when someone reacts or replies to your active text story.",
  },
  {
    key: "communitiesEnabled",
    label: "Campus Circles",
    description: "Notify on circle approvals and community activity.",
  },
  {
    key: "eventsEnabled",
    label: "Campus Events",
    description: "Notify on RSVPs or event updates for meetups you join or organize.",
  },
];

export function NotificationSettingsView() {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();
  const [loadedUserId, setLoadedUserId] = React.useState<string | null>(null);
  const [prefs, setPrefs] = React.useState<NotificationPreferenceSettings>({
    likesEnabled: true,
    commentsEnabled: true,
    followersEnabled: true,
    matchesEnabled: true,
    messagesEnabled: true,
    storiesEnabled: true,
    communitiesEnabled: true,
    eventsEnabled: true,
  });

  const loading = Boolean(
    backendMode === "supabase" && session && loadedUserId !== session.userId,
  );

  React.useEffect(() => {
    if (backendMode !== "supabase" || !session) return;
    let active = true;
    const uid = session.userId;
    notificationService
      .getCentreOverview(uid, "all", false)
      .then((res) => {
        if (!active) return;
        setPrefs(res.preferences);
        setLoadedUserId(uid);
      })
      .catch(() => {
        if (active) setLoadedUserId(uid);
      });
    return () => {
      active = false;
    };
  }, [backendMode, session]);

  const handleToggle = async (
    key: keyof NotificationPreferenceSettings,
    checked: boolean,
  ) => {
    const previous = prefs;
    setPrefs({ ...prefs, [key]: checked });
    if (backendMode !== "supabase") return;

    try {
      const updated = await notificationService.updatePreferences({
        [key]: checked,
      });
      setPrefs(updated);
      toast({ title: "Notification preference updated" });
    } catch (error) {
      setPrefs(previous);
      toast({
        title: "Could not update preference",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Notification Controls"
        title="Notification preferences"
        description="Choose exactly which social, dating, messaging, community, and event alerts trigger for your account."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.notifications}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Notification Centre
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-80 w-full rounded-3xl" />
      ) : (
        <Card className="space-y-3 p-5 sm:p-6">
          <div className="mb-2 flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--accent-rose)]" />
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Alert Categories
            </h2>
          </div>

          {PREF_ROWS.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-3.5"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {row.label}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {row.description}
                </p>
              </div>
              <Switch
                checked={prefs[row.key]}
                onCheckedChange={(checked) =>
                  void handleToggle(row.key, checked)
                }
                aria-label={row.label}
              />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

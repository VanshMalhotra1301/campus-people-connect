"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MessageCircle, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { messagingSettingsSchema } from "@/lib/validation/messaging";
import { useAuth } from "@/providers/auth-provider";
import { messagingService } from "@/services/messaging/messaging.service";

export function MessagingSettingsView() {
  const { account, refreshSession } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [allowRequests, setAllowRequests] = React.useState(true);
  const [readReceipts, setReadReceipts] = React.useState(true);
  const [showPresence, setShowPresence] = React.useState(true);

  const userId = account?.id;

  React.useEffect(() => {
    if (!userId) return;
    let active = true;
    messagingService
      .getMessagingSettings(userId)
      .then((cfg) => {
        if (!active) return;
        setAllowRequests(cfg.allowMessageRequests);
        setReadReceipts(cfg.readReceiptsEnabled);
        setShowPresence(cfg.showOnlinePresence);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = messagingSettingsSchema.safeParse({
      allowMessageRequests: allowRequests,
      readReceiptsEnabled: readReceipts,
      showOnlinePresence: showPresence,
    });
    if (!parsed.success) return;

    setSaving(true);
    try {
      await messagingService.saveMessagingSettings(parsed.data);
      await refreshSession();
      toast({
        title: "Messaging settings updated",
        description:
          "Your request, read receipt, and presence privacy settings are live.",
        tone: "romance",
      });
    } catch (err) {
      toast({
        title: "Could not save messaging settings",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Messaging Privacy"
        title="Chat, Requests & Presence Controls"
        description="Manage who can initiate conversations with you and control how read receipts and active status are shared."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.messages}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Messages</span>
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-64 w-full rounded-3xl" />
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <Card className="space-y-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <MessageCircle
                    className="h-4 w-4 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  Allow Incoming Message Requests
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  When disabled, only mutual matches can start new chats with
                  you.
                </p>
              </div>
              <Switch
                checked={allowRequests}
                onCheckedChange={setAllowRequests}
                aria-label="Allow incoming message requests"
              />
            </div>

            <div className="flex items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Send Read Receipts
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  When turned off, your seen status is not broadcast to peers in
                  chats.
                </p>
              </div>
              <Switch
                checked={readReceipts}
                onCheckedChange={setReadReceipts}
                aria-label="Send read receipts"
              />
            </div>

            <div className="flex items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--accent-lavender)]"
                    aria-hidden="true"
                  />
                  Show Online Presence &amp; Last Active
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Always hidden from blocked accounts automatically.
                </p>
              </div>
              <Switch
                checked={showPresence}
                onCheckedChange={setShowPresence}
                aria-label="Show online presence"
              />
            </div>

            <div className="flex justify-end border-t border-[var(--border-subtle)] pt-4">
              <Button type="submit" disabled={saving}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? "Saving..." : "Save Messaging Settings"}</span>
              </Button>
            </div>
          </Card>
        </form>
      )}
    </div>
  );
}

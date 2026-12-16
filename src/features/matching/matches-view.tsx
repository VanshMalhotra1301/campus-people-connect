"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Flag,
  Heart,
  MessageCircle,
  ShieldBan,
  Sparkles,
  User,
  UserMinus,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { datingService } from "@/services/dating/dating.service";
import { messagingService } from "@/services/messaging/messaging.service";
import type { ActiveMatchItem, MatchSource } from "@/types";

const SOURCE_BADGES: Record<MatchSource, string> = {
  swipe: "Swipe Match",
  super_like: "Super Like",
  secret_crush: "Secret Crush",
  blind_match: "Blind Match",
  compliment: "First Move",
};

function isNewMatch(iso: string): boolean {
  const ageMs = Date.now() - new Date(iso).getTime();
  return ageMs <= 72 * 60 * 60 * 1000;
}

export function MatchesView() {
  const router = useRouter();
  const { account, toggleBlockUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [matches, setMatches] = React.useState<ActiveMatchItem[]>([]);
  const [unmatchTarget, setUnmatchTarget] =
    React.useState<ActiveMatchItem | null>(null);
  const [reportTarget, setReportTarget] =
    React.useState<ActiveMatchItem | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    datingService
      .getMatches()
      .then((list) => {
        if (!active) return;
        setMatches(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoading(false);
        toast({
          title: "Could not load matches",
          description:
            err instanceof Error ? err.message : "Try refreshing the page.",
          tone: "default",
        });
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleUnmatch = async () => {
    if (!unmatchTarget || busy) return;
    setBusy(true);
    try {
      await datingService.unmatch(unmatchTarget.matchId);
      setMatches((prev) =>
        prev.filter((item) => item.matchId !== unmatchTarget.matchId),
      );
      toast({
        title: `Unmatched ${unmatchTarget.profile.displayName}`,
        description: "Removed from your active matches list cleanly.",
        tone: "default",
      });
      setUnmatchTarget(null);
    } catch (err) {
      toast({
        title: "Unmatch failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async (item: ActiveMatchItem) => {
    if (!account?.id || busy) return;
    setBusy(true);
    try {
      await toggleBlockUser(item.profile.userId);
      setMatches((prev) => prev.filter((m) => m.matchId !== item.matchId));
      toast({
        title: `Blocked @${item.profile.username}`,
        description:
          "Removed from active matches and excluded from discovery.",
        tone: "default",
      });
    } catch (err) {
      toast({
        title: "Block failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const newMatches = matches.filter((m) => isNewMatch(m.matchedAt));
  const recentMatches = matches.slice(0, 8);

  const renderList = (list: ActiveMatchItem[], emptyTitle: string) => {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={Heart}
          title={emptyTitle}
          description="Keep exploring Discover, Secret Admirers, or Crush Lab to spark real mutual connections."
          action={
            <Button asChild>
              <Link href={SITE_CONFIG.routes.discover}>Open Discover</Link>
            </Button>
          }
        />
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((match) => (
          <Card
            key={match.matchId}
            className="flex flex-col justify-between gap-4 border-[var(--border-romantic)]/60 p-5"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    src={match.profile.avatarUrl}
                    alt={match.profile.displayName}
                    initials={match.profile.initials}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                      {match.profile.displayName}
                      {match.profile.age ? `, ${match.profile.age}` : ""}
                    </h3>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      @{match.profile.username}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      <span>
                        Matched{" "}
                        {new Date(match.matchedAt).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                </div>
                <Badge variant="romantic">
                  {SOURCE_BADGES[match.source] ?? "Active Match"}
                </Badge>
              </div>

              {match.profile.sharedInterests.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {match.profile.sharedInterests.slice(0, 4).map((tag) => (
                    <Badge key={tag} variant="violet">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 text-[var(--accent-rose)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Active Mutual Match
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReportTarget(match)}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    <Flag className="h-3 w-3" aria-hidden="true" />
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBlock(match)}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-red-300"
                  >
                    <ShieldBan className="h-3 w-3" aria-hidden="true" />
                    Block
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button variant="secondary" size="sm" asChild>
                <Link
                  href={`${SITE_CONFIG.routes.discoverProfile}/${match.profile.username}`}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Profile</span>
                </Link>
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const convId = await messagingService.openMatchConversation(
                      match.matchId,
                    );
                    router.push(`${SITE_CONFIG.routes.messages}/${convId}`);
                  } catch (err) {
                    toast({
                      title: "Could not open conversation",
                      description:
                        err instanceof Error ? err.message : "Try again later.",
                      tone: "default",
                    });
                    setBusy(false);
                  }
                }}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chat</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUnmatchTarget(match)}
              >
                <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unmatch</span>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Your Mutual Matches"
        subtitle="Real mutual connections created from Discover swipes, Secret Admirers, Blind Match reveals, and First Move notes."
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-52 w-full rounded-3xl" />
          <Skeleton className="h-52 w-full rounded-3xl" />
        </div>
      ) : (
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Matches ({matches.length})</TabsTrigger>
            <TabsTrigger value="new">New Matches ({newMatches.length})</TabsTrigger>
            <TabsTrigger value="recent">Recent ({recentMatches.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            {renderList(matches, "No mutual matches yet")}
          </TabsContent>
          <TabsContent value="new">
            {renderList(newMatches, "No new matches in the last 72 hours")}
          </TabsContent>
          <TabsContent value="recent">
            {renderList(recentMatches, "No recent matches yet")}
          </TabsContent>
        </Tabs>
      )}

      {/* Unmatch Confirmation Dialog */}
      <Dialog
        open={Boolean(unmatchTarget)}
        onOpenChange={(open) => {
          if (!open) setUnmatchTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unmatch {unmatchTarget?.profile.displayName}?</DialogTitle>
            <DialogDescription>
              They will be removed from your active matches list. Essential
              safety and audit records are preserved internally while ending
              mutual visibility.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUnmatchTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void handleUnmatch()}
            >
              {busy ? "Updating..." : "Confirm Unmatch"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {reportTarget ? (
        <ReportDialog
          open={Boolean(reportTarget)}
          onOpenChange={(open: boolean) => {
            if (!open) setReportTarget(null);
          }}
          targetType="profile"
          targetId={reportTarget.profile.userId}
          targetLabel={`@${reportTarget.profile.username}`}
        />
      ) : null}
    </div>
  );
}

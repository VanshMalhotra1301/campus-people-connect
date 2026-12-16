"use client";

import * as React from "react";
import Link from "next/link";
import {
  EyeOff,
  Heart,
  HeartHandshake,
  Lock,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { MatchCelebrationModal } from "@/features/dating/match-celebration-modal";
import { useToast } from "@/hooks/use-toast";
import { datingService } from "@/services/dating/dating.service";
import type { DatingCandidateCard, SecretAdmirerSummary } from "@/types";

export function SecretAdmirersView() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [summary, setSummary] = React.useState<SecretAdmirerSummary | null>(
    null,
  );
  const [candidates, setCandidates] = React.useState<DatingCandidateCard[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [revealedProfile, setRevealedProfile] =
    React.useState<DatingCandidateCard | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [admirers, feed] = await Promise.all([
        datingService.getSecretAdmirerSummary(),
        datingService.getDiscoveryFeed({ limit: 8 }),
      ]);
      setSummary(admirers);
      setCandidates(feed.items);
    } catch (err) {
      toast({
        title: "Could not load Secret Admirers",
        description:
          err instanceof Error ? err.message : "Try refreshing the page.",
        tone: "default",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      datingService.getSecretAdmirerSummary(),
      datingService.getDiscoveryFeed({ limit: 8 }),
    ])
      .then(([admirers, feed]) => {
        if (!active) return;
        setSummary(admirers);
        setCandidates(feed.items);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoading(false);
        toast({
          title: "Could not load Secret Admirers",
          description:
            err instanceof Error ? err.message : "Try refreshing the page.",
          tone: "default",
        });
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const sentSet = React.useMemo(
    () => new Set(summary?.sentCrushes.map((c) => c.targetId) ?? []),
    [summary],
  );

  const handleSendCrush = async (candidate: DatingCandidateCard) => {
    setBusyId(candidate.userId);
    try {
      const res = await datingService.sendSecretLike(candidate.userId);
      if (res.matched) {
        setRevealedProfile(res.matchedProfile ?? candidate);
      } else {
        toast({
          title: `Secret Crush sent to ${candidate.displayName}`,
          description:
            "Strictly private: they will never see your identity unless the interest is mutual.",
          tone: "romance",
        });
      }
      await loadData();
    } catch (err) {
      toast({
        title: "Could not send Secret Crush",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdraw = async (targetId: string) => {
    setBusyId(targetId);
    try {
      await datingService.removeSecretLike(targetId);
      toast({
        title: "Secret Crush withdrawn",
        description: "Removed cleanly before any mutual reveal.",
        tone: "default",
      });
      await loadData();
    } catch (err) {
      toast({
        title: "Could not withdraw crush",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Secret Admirers"
        subtitle="Express quiet interest safely. One-sided secret crushes never reveal sender identities in API responses, notifications, or UI."
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-44 w-full rounded-3xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Masked Incoming Secret Admirers */}
          <Card className="space-y-4 border-[var(--border-romantic)] bg-gradient-to-br from-[var(--bg-burgundy-tint)]/60 to-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-rose)]/20 text-[var(--accent-rose)]">
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Your Secret Admirers ({summary?.pendingAdmirersCount ?? 0})
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Masked cards protect sender confidentiality until you also
                    express interest.
                  </p>
                </div>
              </div>
              <Badge variant="violet">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Zero-Leak Server Privacy</span>
              </Badge>
            </div>

            {summary && summary.maskedAdmirers.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {summary.maskedAdmirers.map((slot) => (
                  <div
                    key={slot.maskedSlot}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--border-romantic)]/60 bg-[var(--bg-elevated)]/85 p-4"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-rose)]/25 to-[var(--accent-violet)]/25 text-[var(--accent-rose)]">
                      <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {slot.label}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {slot.subtitle}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 text-xs text-[var(--text-secondary)]">
                No masked pending admirers right now. Keep your Discover
                profile active to let people crush quietly.
              </p>
            )}
          </Card>

          {/* 2. Send a Secret Crush from Eligible Campus Candidates */}
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Send a Secret Crush
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pick someone eligible. If they feel the same way independently,
                  both identities reveal immediately!
                </p>
              </div>
              <Button variant="secondary" size="sm" asChild>
                <Link href={SITE_CONFIG.routes.discover}>Browse Discover</Link>
              </Button>
            </div>

            {candidates.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No new Discover candidates ready right now. Visit Discover or
                Preferences to expand eligible peers.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {candidates.slice(0, 4).map((cand) => {
                  const alreadySent = sentSet.has(cand.userId);
                  return (
                    <div
                      key={cand.userId}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={cand.avatarUrl}
                          alt={cand.displayName}
                          initials={cand.initials}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {cand.displayName}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            @{cand.username}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant={alreadySent ? "outline" : "primary"}
                        size="sm"
                        disabled={alreadySent || busyId === cand.userId}
                        onClick={() => void handleSendCrush(cand)}
                        className="w-full"
                      >
                        <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {alreadySent
                            ? "Crush Sent"
                            : busyId === cand.userId
                              ? "Sending..."
                              : "Secret Crush"}
                        </span>
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* 3. Your Secret Crushes (Sent by Caller) */}
            <Card className="space-y-4 p-5">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Your Secret Crushes ({summary?.sentCrushes.length ?? 0})
              </h2>

              {summary && summary.sentCrushes.length > 0 ? (
                <div className="space-y-3">
                  {summary.sentCrushes.map((crush) => (
                    <div
                      key={crush.targetId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          src={crush.profile.avatarUrl}
                          alt={crush.profile.displayName}
                          initials={crush.profile.initials}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {crush.profile.displayName}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            @{crush.profile.username} •{" "}
                            {crush.status === "revealed"
                              ? "Mutual Reveal!"
                              : "Private Pending"}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          variant={
                            crush.status === "revealed" ? "romantic" : "default"
                          }
                        >
                          {crush.status === "revealed" ? "Revealed" : "Hidden"}
                        </Badge>
                        {crush.status === "pending" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === crush.targetId}
                            onClick={() => void handleWithdraw(crush.targetId)}
                            aria-label={`Withdraw crush for ${crush.profile.displayName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={HeartHandshake}
                  title="No secret crushes sent yet"
                  description="Tap Secret Crush on any eligible student's profile or above to express discreet interest."
                />
              )}
            </Card>

            {/* 4. Revealed Mutual Secret Matches */}
            <Card className="space-y-4 p-5">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Revealed Mutual Crushes ({summary?.revealedMatches.length ?? 0})
              </h2>

              {summary && summary.revealedMatches.length > 0 ? (
                <div className="space-y-3">
                  {summary.revealedMatches.map((rev) => (
                    <div
                      key={rev.matchId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 p-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          src={rev.profile.avatarUrl}
                          alt={rev.profile.displayName}
                          initials={rev.profile.initials}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                            {rev.profile.displayName}
                          </p>
                          <p className="truncate text-xs text-[var(--text-secondary)]">
                            @{rev.profile.username} • Revealed{" "}
                            {new Date(rev.matchedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button variant="secondary" size="sm" asChild>
                        <Link
                          href={`${SITE_CONFIG.routes.discoverProfile}/${rev.profile.username}`}
                        >
                          <User className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Profile</span>
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Sparkles}
                  title="No revealed secret matches yet"
                  description="When both sides quietly select each other, the match unlocks right here."
                />
              )}
            </Card>
          </div>
        </div>
      )}

      <MatchCelebrationModal
        open={Boolean(revealedProfile)}
        onOpenChange={(open) => {
          if (!open) setRevealedProfile(null);
        }}
        matchedProfile={revealedProfile}
        matchSource="secret_crush"
      />
    </div>
  );
}

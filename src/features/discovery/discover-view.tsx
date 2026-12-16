"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValue, useTransform } from "motion/react";
import {
  Flag,
  GraduationCap,
  Heart,
  HeartHandshake,
  MessageSquarePlus,
  Music,
  RotateCcw,
  ShieldBan,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import { VybeAvatarArtwork } from "@/components/branding/vybe-avatar";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { parseVybeAvatarToken } from "@/config/avatars";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { FirstMoveDialog } from "@/features/dating/first-move-dialog";
import { MatchCelebrationModal } from "@/features/dating/match-celebration-modal";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { datingService } from "@/services/dating/dating.service";
import { formatCompatibilityHeadline } from "@/services/dating/ranking";
import type {
  DatingCandidateCard,
  MatchSource,
  SwipeActionType,
} from "@/types";

interface SwipeCardProps {
  candidate: DatingCandidateCard;
  onSwipe: (action: SwipeActionType) => void;
  disabled: boolean;
}

function InteractiveSwipeCard({
  candidate,
  onSwipe,
  disabled,
}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-11, 11]);
  const likeOpacity = useTransform(x, [45, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -45], [1, 0]);

  const avatarMeta = parseVybeAvatarToken(
    candidate.avatarUrl,
    candidate.username,
  );
  const compatibilityText = formatCompatibilityHeadline(candidate);

  return (
    <motion.div
      style={{ x, rotate }}
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.65}
      onDragEnd={(_, info) => {
        if (disabled) return;
        if (info.offset.x > 115 || info.velocity.x > 550) {
          onSwipe("like");
        } else if (info.offset.x < -115 || info.velocity.x < -550) {
          onSwipe("pass");
        }
      }}
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.22 }}
      className="relative cursor-grab select-none active:cursor-grabbing"
    >
      <Card className="overflow-hidden border-[var(--border-romantic)] bg-gradient-to-b from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-burgundy-tint)]/35 shadow-2xl">
        {/* Swipe Visual Stamps */}
        <motion.div
          style={{ opacity: likeOpacity }}
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-5 z-20 rounded-2xl border-2 border-[var(--accent-rose)] bg-[var(--bg-elevated)]/85 px-4 py-1.5 text-sm font-extrabold tracking-[0.2em] text-[var(--accent-rose)]"
        >
          LIKE
        </motion.div>
        <motion.div
          style={{ opacity: passOpacity }}
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-5 z-20 rounded-2xl border-2 border-[var(--text-muted)] bg-[var(--bg-elevated)]/85 px-4 py-1.5 text-sm font-extrabold tracking-[0.2em] text-[var(--text-secondary)]"
        >
          PASS
        </motion.div>

        {/* Text-First SVG Emblem & Gradient Hero Stage */}
        <div
          style={{ backgroundImage: avatarMeta.paletteConfig.gradientCss }}
          className="relative flex min-h-[260px] flex-col justify-between overflow-hidden p-5 text-white"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl border-2 border-white/25 bg-black/20 shadow-lg text-2xl">
              <VybeAvatarArtwork
                token={candidate.avatarUrl}
                initials={candidate.initials}
                seed={candidate.username}
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              asChild
              className="shrink-0 bg-black/45 text-white border-white/25 hover:bg-black/65"
            >
              <Link
                href={`${SITE_CONFIG.routes.discoverProfile}/${candidate.username}`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full Profile</span>
              </Link>
            </Button>
          </div>

          <div className="mt-6 space-y-2">
            <div>
              <h2 className="truncate text-2xl font-bold tracking-tight">
                {candidate.displayName}
                {candidate.age ? `, ${candidate.age}` : ""}
              </h2>
              <p className="truncate text-xs text-white/85">
                @{candidate.username}
                {candidate.pronouns ? ` • ${candidate.pronouns}` : ""}
              </p>
            </div>

            {candidate.college?.universityName ||
            candidate.college?.collegeName ? (
              <p className="flex items-center gap-1.5 text-xs text-white/90">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {candidate.college.collegeName ||
                    candidate.college.universityName}
                  {candidate.college.department
                    ? ` • ${candidate.college.department}`
                    : ""}
                </span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Rich Compatibility & Story Section */}
        <div className="space-y-4 p-5">
          {/* Deterministic Vibe Signal Strip */}
          <div className="rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-rose)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{compatibilityText}</span>
            </div>
            {candidate.signals.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {candidate.signals.slice(0, 3).map((sig) => (
                  <Badge key={sig.label} variant="violet">
                    {sig.label}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          {candidate.bio ? (
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {candidate.bio}
            </p>
          ) : null}

          {candidate.relationshipIntentions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {candidate.relationshipIntentions.slice(0, 3).map((intent) => (
                <Badge key={intent} variant="default">
                  {intent}
                </Badge>
              ))}
            </div>
          ) : null}

          {candidate.interests.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {candidate.interests.slice(0, 6).map((interest) => {
                const shared = candidate.sharedInterests.includes(interest);
                return (
                  <Badge
                    key={interest}
                    variant={shared ? "romantic" : "default"}
                  >
                    {interest}
                  </Badge>
                );
              })}
            </div>
          ) : null}

          {candidate.prompts[0] ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-lavender)]">
                {candidate.prompts[0].question}
              </p>
              <p className="mt-1 text-sm text-[var(--text-primary)]">
                &ldquo;{candidate.prompts[0].answer}&rdquo;
              </p>
            </div>
          ) : null}

          {candidate.pinnedSong ? (
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Music
                className="h-3.5 w-3.5 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <span className="truncate">{candidate.pinnedSong}</span>
            </div>
          ) : null}
        </div>
      </Card>
    </motion.div>
  );
}

export function DiscoverView() {
  const { account, toggleBlockUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [eligible, setEligible] = React.useState(true);
  const [ineligibleReason, setIneligibleReason] = React.useState<string | null>(
    null,
  );
  const [queue, setQueue] = React.useState<DatingCandidateCard[]>([]);
  const [hasMore, setHasMore] = React.useState(false);
  const [nextCursorScore, setNextCursorScore] = React.useState<number | null>(
    null,
  );
  const [nextCursorId, setNextCursorId] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState(false);
  const [canUndo, setCanUndo] = React.useState(false);

  const [celebrationProfile, setCelebrationProfile] =
    React.useState<DatingCandidateCard | null>(null);
  const [celebrationSource, setCelebrationSource] =
    React.useState<MatchSource>("swipe");
  const [firstMoveTarget, setFirstMoveTarget] =
    React.useState<DatingCandidateCard | null>(null);
  const [reportTarget, setReportTarget] =
    React.useState<DatingCandidateCard | null>(null);

  const loadFeed = React.useCallback(
    async (append = false, cursorScore?: number | null, cursorId?: string | null) => {
      try {
        const res = await datingService.getDiscoveryFeed({
          limit: 8,
          cursorScore: cursorScore ?? null,
          cursorId: cursorId ?? null,
        });
        setEligible(res.eligible);
        setIneligibleReason(res.reason);
        setHasMore(res.hasMore);
        setNextCursorScore(res.nextCursorScore);
        setNextCursorId(res.nextCursorId);
        setQueue((prev) => (append ? [...prev, ...res.items] : res.items));
        if (res.eligible && !append) {
          void datingService.recordDiscoveryStreak().catch(() => {});
        }
      } catch (err) {
        toast({
          title: "Could not load Discover",
          description:
            err instanceof Error ? err.message : "Try refreshing the page.",
          tone: "default",
        });
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  React.useEffect(() => {
    let active = true;
    datingService
      .getDiscoveryFeed({ limit: 8 })
      .then((res) => {
        if (!active) return;
        setEligible(res.eligible);
        setIneligibleReason(res.reason);
        setHasMore(res.hasMore);
        setNextCursorScore(res.nextCursorScore);
        setNextCursorId(res.nextCursorId);
        setQueue(res.items);
        setLoading(false);
        if (res.eligible) {
          void datingService.recordDiscoveryStreak().catch(() => {});
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoading(false);
        toast({
          title: "Could not load Discover",
          description:
            err instanceof Error ? err.message : "Try refreshing the page.",
          tone: "default",
        });
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const currentCandidate = queue[0] ?? null;

  const handleSwipe = React.useCallback(
    async (action: SwipeActionType) => {
      if (!currentCandidate || busyAction) return;
      setBusyAction(true);
      const swipedProfile = currentCandidate;
      setQueue((prev) => prev.slice(1));

      try {
        const result = await datingService.swipe(swipedProfile.userId, action);
        if (result.matched) {
          setCanUndo(false);
          setCelebrationProfile(result.matchedProfile ?? swipedProfile);
          setCelebrationSource(result.matchSource ?? "swipe");
        } else {
          setCanUndo(true);
          toast({
            title:
              action === "super_like"
                ? `Super Liked ${swipedProfile.displayName}`
                : action === "like"
                  ? `Liked ${swipedProfile.displayName}`
                  : `Passed on ${swipedProfile.displayName}`,
            description:
              action === "pass"
                ? "Moved forward in your Discover queue."
                : "Saved privately. Identity only reveals on a mutual match.",
            tone: action === "pass" ? "default" : "romance",
          });
        }

        if (queue.length <= 3 && hasMore && nextCursorId) {
          void loadFeed(true, nextCursorScore, nextCursorId);
        }
      } catch (err) {
        setQueue((prev) => [swipedProfile, ...prev]);
        toast({
          title: "Swipe could not be recorded",
          description:
            err instanceof Error ? err.message : "Please try again.",
          tone: "default",
        });
      } finally {
        setBusyAction(false);
      }
    },
    [
      busyAction,
      currentCandidate,
      hasMore,
      loadFeed,
      nextCursorId,
      nextCursorScore,
      queue.length,
      toast,
    ],
  );

  const handleUndo = async () => {
    if (busyAction || !canUndo) return;
    setBusyAction(true);
    try {
      const res = await datingService.undoLastSwipe();
      if (res.undone && res.restoredProfile) {
        const restored = res.restoredProfile;
        setQueue((prev) => [
          restored,
          ...prev.filter((item) => item.userId !== restored.userId),
        ]);
        setCanUndo(false);
        toast({
          title: "Previous action undone",
          description: `${restored.displayName} returned to the top of your deck.`,
          tone: "default",
        });
      } else {
        setCanUndo(false);
        toast({
          title: "Nothing to undo",
          description:
            res.reason === "cannot_undo_matched_swipe"
              ? "Matched swipes can be managed cleanly in /matches."
              : "No recent undoable swipe found.",
          tone: "default",
        });
      }
    } catch (err) {
      toast({
        title: "Undo unavailable",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSecretCrush = async (candidate: DatingCandidateCard) => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      const res = await datingService.sendSecretLike(candidate.userId);
      if (res.matched) {
        setCelebrationProfile(res.matchedProfile ?? candidate);
        setCelebrationSource("secret_crush");
      } else {
        toast({
          title: "Secret Crush sent privately",
          description: `${candidate.displayName} won't know unless the feeling is mutual.`,
          tone: "romance",
        });
      }
    } catch (err) {
      toast({
        title: "Could not send Secret Crush",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "default",
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleBlock = async (candidate: DatingCandidateCard) => {
    if (!account?.id) return;
    try {
      await toggleBlockUser(candidate.userId);
      setQueue((prev) => prev.filter((item) => item.userId !== candidate.userId));
      toast({
        title: `Blocked @${candidate.username}`,
        description:
          "Removed from your Discover queue and dating interactions.",
        tone: "default",
      });
    } catch (err) {
      toast({
        title: "Could not block user",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    }
  };

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !currentCandidate ||
        busyAction ||
        Boolean(celebrationProfile) ||
        Boolean(firstMoveTarget) ||
        Boolean(reportTarget)
      ) {
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void handleSwipe("pass");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        void handleSwipe("like");
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        void handleSwipe("super_like");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    busyAction,
    celebrationProfile,
    currentCandidate,
    firstMoveTarget,
    handleSwipe,
    reportTarget,
  ]);

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Discover Campus Vibes"
        subtitle="Swipe thoughtfully with transparent compatibility signals. Left to pass, right to like, or open Crush Lab for blind & first-move discovery."
        rightSlot={
          <Button variant="secondary" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.datingPreferences}>
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Preferences</span>
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="mx-auto max-w-md space-y-4">
          <Skeleton className="aspect-[4/4.5] w-full rounded-3xl" />
          <div className="flex justify-center gap-4">
            <Skeleton className="h-14 w-14 rounded-full" />
            <Skeleton className="h-14 w-14 rounded-full" />
            <Skeleton className="h-14 w-14 rounded-full" />
          </div>
        </div>
      ) : !eligible ? (
        <Card className="mx-auto max-w-lg p-6 text-center space-y-4 border-[var(--border-romantic)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]">
            <Heart className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {ineligibleReason === "dating_paused"
              ? "Dating Discovery is Paused"
              : ineligibleReason === "age_18_plus_required"
                ? "18+ Adult Eligibility Required"
                : "Opt In to 18+ Dating Discovery"}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {ineligibleReason === "dating_paused"
              ? "Your profile is resting safely from Discover while your existing matches remain accessible."
              : "Dating on VYBE is strictly opt-in for verified 18+ self-declared adults. Enable Dating or Both mode in Preferences to start discovering."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Button asChild>
              <Link href={SITE_CONFIG.routes.datingPreferences}>
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Configure Dating Mode</span>
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href={SITE_CONFIG.routes.matches}>View My Matches</Link>
            </Button>
          </div>
        </Card>
      ) : !currentCandidate ? (
        <EmptyState
          icon={Sparkles}
          title="You've explored everyone matching your current filters"
          description="Check back soon as new students join, broaden your college/age range in Preferences, or try Crush Lab."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button variant="secondary" asChild>
                <Link href={SITE_CONFIG.routes.datingPreferences}>
                  Adjust Filters
                </Link>
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setLoading(true);
                  void loadFeed(false);
                }}
              >
                Refresh Queue
              </Button>
            </div>
          }
        />
      ) : (
        <div className="mx-auto max-w-md space-y-4">
          <InteractiveSwipeCard
            key={currentCandidate.userId}
            candidate={currentCandidate}
            onSwipe={(action) => void handleSwipe(action)}
            disabled={busyAction}
          />

          {/* Accessible Action Controls */}
          <div className="flex items-center justify-center gap-3 pt-1">
            <IconButton
              label="Undo last swipe"
              variant="subtle"
              size="lg"
              disabled={!canUndo || busyAction}
              onClick={() => void handleUndo()}
              className="h-12 w-12 rounded-full"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </IconButton>

            <IconButton
              label={`Pass on ${currentCandidate.displayName}`}
              variant="subtle"
              size="lg"
              disabled={busyAction}
              onClick={() => void handleSwipe("pass")}
              className="h-14 w-14 rounded-full border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-red-400/50 hover:text-red-300"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </IconButton>

            <IconButton
              label={`Super Like ${currentCandidate.displayName}`}
              variant="romantic"
              size="lg"
              disabled={busyAction}
              onClick={() => void handleSwipe("super_like")}
              className="h-12 w-12 rounded-full text-[var(--accent-lavender)]"
            >
              <Star className="h-5 w-5" aria-hidden="true" />
            </IconButton>

            <IconButton
              label={`Like ${currentCandidate.displayName}`}
              variant="romantic"
              size="lg"
              disabled={busyAction}
              onClick={() => void handleSwipe("like")}
              className="h-14 w-14 rounded-full bg-gradient-to-br from-[var(--accent-rose)] to-[var(--accent-violet)] text-white shadow-lg"
            >
              <Heart className="h-6 w-6 fill-current" aria-hidden="true" />
            </IconButton>

            <IconButton
              label={`Send First Move note to ${currentCandidate.displayName}`}
              variant="subtle"
              size="lg"
              disabled={busyAction}
              onClick={() => setFirstMoveTarget(currentCandidate)}
              className="h-12 w-12 rounded-full"
            >
              <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => void handleSecretCrush(currentCandidate)}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--accent-rose)] hover:underline"
            >
              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send Secret Crush</span>
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setReportTarget(currentCandidate)}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Report</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBlock(currentCandidate)}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-red-300"
              >
                <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Block</span>
              </button>
            </div>
          </div>

          <p className="text-center text-[11px] text-[var(--text-muted)]">
            Keyboard shortcuts: Left Arrow (Pass) • Right Arrow (Like) • Up
            Arrow (Super Like)
          </p>
        </div>
      )}

      <MatchCelebrationModal
        open={Boolean(celebrationProfile)}
        onOpenChange={(open) => {
          if (!open) setCelebrationProfile(null);
        }}
        matchedProfile={celebrationProfile}
        matchSource={celebrationSource}
      />

      <FirstMoveDialog
        open={Boolean(firstMoveTarget)}
        onOpenChange={(open) => {
          if (!open) setFirstMoveTarget(null);
        }}
        candidate={firstMoveTarget}
        contextSource="discover"
      />

      {reportTarget ? (
        <ReportDialog
          open={Boolean(reportTarget)}
          onOpenChange={(open: boolean) => {
            if (!open) setReportTarget(null);
          }}
          targetType="profile"
          targetId={reportTarget.userId}
          targetLabel={`@${reportTarget.username}`}
        />
      ) : null}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  EyeOff,
  Flame,
  Heart,
  HeartHandshake,
  Info,
  MessageSquarePlus,
  Send,
  Sparkles,
  User,
  Users,
  WandSparkles,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { FirstMoveDialog } from "@/features/dating/first-move-dialog";
import { MatchCelebrationModal } from "@/features/dating/match-celebration-modal";
import { useToast } from "@/hooks/use-toast";
import { blindMatchAnswerSchema } from "@/lib/validation/dating";
import { useAuth } from "@/providers/auth-provider";
import { datingService } from "@/services/dating/dating.service";
import { formatCompatibilityHeadline } from "@/services/dating/ranking";
import type {
  BlindMatchOverview,
  ComplimentsInbox,
  DailyCrushBatch,
  DatingCandidateCard,
  DatingPreferencesConfig,
  DiscoveryStreakInfo,
  MatchSource,
} from "@/types";

const BLIND_PROMPTS = [
  "What kind of campus evening feels effortlessly memorable?",
  "If we had an unscheduled free afternoon on campus, what would we do?",
  "What small detail in someone immediately makes you smile?",
];

export function CrushLabView() {
  const { account } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [dailyBatch, setDailyBatch] = React.useState<DailyCrushBatch | null>(
    null,
  );
  const [inbox, setInbox] = React.useState<ComplimentsInbox | null>(null);
  const [blind, setBlind] = React.useState<BlindMatchOverview | null>(null);
  const [streak, setStreak] = React.useState<DiscoveryStreakInfo | null>(null);
  const [prefs, setPrefs] = React.useState<DatingPreferencesConfig | null>(
    null,
  );

  const [blindPrompt, setBlindPrompt] = React.useState(BLIND_PROMPTS[0]);
  const [blindAnswer, setBlindAnswer] = React.useState("");
  const [replyBySession, setReplyBySession] = React.useState<
    Record<string, string>
  >({});
  const [busy, setBusy] = React.useState(false);

  const [firstMoveTarget, setFirstMoveTarget] =
    React.useState<DatingCandidateCard | null>(null);
  const [celebrationProfile, setCelebrationProfile] =
    React.useState<DatingCandidateCard | null>(null);
  const [celebrationSource, setCelebrationSource] =
    React.useState<MatchSource>("compliment");

  const userId = account?.id;

  const loadCrushLab = React.useCallback(async () => {
    try {
      const [batch, compliments, blindRes, streakRes, prefRes] =
        await Promise.all([
          datingService.getDailyCrushBatch(4),
          datingService.getComplimentsInbox(),
          datingService.getBlindMatchOverview(),
          datingService.recordDiscoveryStreak(),
          userId
            ? datingService.getPreferences(userId)
            : Promise.resolve(null),
        ]);
      setDailyBatch(batch);
      setInbox(compliments);
      setBlind(blindRes);
      setStreak(streakRes);
      setPrefs(prefRes);
    } catch (err) {
      toast({
        title: "Could not load Crush Lab",
        description:
          err instanceof Error ? err.message : "Try refreshing the page.",
        tone: "default",
      });
    } finally {
      setLoading(false);
    }
  }, [userId, toast]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      datingService.getDailyCrushBatch(4),
      datingService.getComplimentsInbox(),
      datingService.getBlindMatchOverview(),
      datingService.recordDiscoveryStreak(),
      userId ? datingService.getPreferences(userId) : Promise.resolve(null),
    ])
      .then(([batch, compliments, blindRes, streakRes, prefRes]) => {
        if (!active) return;
        setDailyBatch(batch);
        setInbox(compliments);
        setBlind(blindRes);
        setStreak(streakRes);
        setPrefs(prefRes);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoading(false);
        toast({
          title: "Could not load Crush Lab",
          description:
            err instanceof Error ? err.message : "Try refreshing the page.",
          tone: "default",
        });
      });
    return () => {
      active = false;
    };
  }, [userId, toast]);

  const handleDailyAction = async (
    candidate: DatingCandidateCard,
    kind: "like" | "secret",
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      if (kind === "secret") {
        const res = await datingService.sendSecretLike(candidate.userId);
        if (res.matched) {
          setCelebrationProfile(res.matchedProfile ?? candidate);
          setCelebrationSource("secret_crush");
        } else {
          toast({
            title: `Secret Crush sent to ${candidate.displayName}`,
            description: "Kept private unless mutual.",
            tone: "romance",
          });
        }
      } else {
        const res = await datingService.swipe(candidate.userId, "like");
        if (res.matched) {
          setCelebrationProfile(res.matchedProfile ?? candidate);
          setCelebrationSource(res.matchSource ?? "swipe");
        } else {
          toast({
            title: `Liked ${candidate.displayName}`,
            description: "Added from Daily Crush.",
            tone: "romance",
          });
        }
      }
      await loadCrushLab();
    } catch (err) {
      toast({
        title: "Action could not be completed",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleComplimentDecision = async (
    complimentId: string,
    decision: "accept" | "dismiss",
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await datingService.respondToCompliment(
        complimentId,
        decision,
      );
      if (res.matched && res.matchedProfile) {
        setCelebrationProfile(res.matchedProfile);
        setCelebrationSource("compliment");
      } else {
        toast({
          title:
            decision === "accept"
              ? "First Move accepted!"
              : "First Move dismissed",
          description:
            decision === "accept"
              ? "Added to your active matches."
              : "Dismissed quietly.",
          tone: decision === "accept" ? "romance" : "default",
        });
      }
      await loadCrushLab();
    } catch (err) {
      toast({
        title: "Could not respond to First Move",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStartBlindSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = blindMatchAnswerSchema.safeParse({
      promptQuestion: blindPrompt,
      answer: blindAnswer,
    });
    if (!parsed.success) {
      toast({
        title: "Check your Blind Match answer",
        description:
          parsed.error.issues[0]?.message ?? "Enter a thoughtful answer.",
        tone: "default",
      });
      return;
    }

    setBusy(true);
    try {
      const res = await datingService.startOrAnswerBlindMatch({
        promptQuestion: parsed.data.promptQuestion,
        answer: parsed.data.answer,
      });
      if (!res.sessionId) {
        toast({
          title: "No new Blind Match pair right now",
          description:
            "Every currently eligible candidate is either already matched or paired.",
          tone: "default",
        });
      } else {
        setBlindAnswer("");
        toast({
          title: "Blind Match round started!",
          description:
            "Your answer is paired anonymously. Photos stay hidden until mutual reveal consent.",
          tone: "romance",
        });
        await loadCrushLab();
      }
    } catch (err) {
      toast({
        title: "Could not start Blind Match",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAnswerExistingBlind = async (
    sessionId: string,
    promptQuestion: string,
  ) => {
    const answer = replyBySession[sessionId] ?? "";
    const parsed = blindMatchAnswerSchema.safeParse({
      promptQuestion,
      answer,
    });
    if (!parsed.success) {
      toast({
        title: "Check your answer",
        description: parsed.error.issues[0]?.message ?? "Write a short reply.",
        tone: "default",
      });
      return;
    }
    setBusy(true);
    try {
      await datingService.startOrAnswerBlindMatch({
        sessionId,
        promptQuestion,
        answer: parsed.data.answer,
      });
      setReplyBySession((prev) => ({ ...prev, [sessionId]: "" }));
      toast({
        title: "Blind Match answer saved",
        description: "Decide below if you'd like to consent to reveal.",
        tone: "romance",
      });
      await loadCrushLab();
    } catch (err) {
      toast({
        title: "Could not save reply",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleBlindConsent = async (sessionId: string, consent: boolean) => {
    setBusy(true);
    try {
      const res = await datingService.respondBlindMatchReveal(
        sessionId,
        consent,
      );
      if (res.revealed && res.revealedProfile) {
        setCelebrationProfile(res.revealedProfile);
        setCelebrationSource("blind_match");
      } else {
        toast({
          title: consent ? "Reveal consent recorded" : "Blind Match passed",
          description: consent
            ? "Profile reveals immediately once your mystery match also consents."
            : "Ended quietly without revealing either identity.",
          tone: consent ? "romance" : "default",
        });
      }
      await loadCrushLab();
    } catch (err) {
      toast({
        title: "Reveal action failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDoubleDate = async () => {
    if (!prefs || !account?.id || busy) return;
    setBusy(true);
    try {
      const updated = await datingService.savePreferences({
        userId: account.id,
        datingEnabled: prefs.datingEnabled,
        friendshipEnabled: prefs.friendshipEnabled,
        discoveryMode: prefs.discoveryMode,
        isPaused: prefs.isPaused,
        minimumAge: prefs.minimumAge,
        maximumAge: prefs.maximumAge,
        relationshipIntentions: prefs.relationshipIntentions,
        preferredColleges: prefs.preferredColleges,
        preferredGraduationYears: prefs.preferredGraduationYears,
        preferredLanguages: prefs.preferredLanguages,
        preferredInterests: prefs.preferredInterests,
        prioritizeSharedInterests: prefs.prioritizeSharedInterests,
        doubleDateReady: !prefs.doubleDateReady,
        confirm18Plus: prefs.ageConfirmed18Plus,
      });
      setPrefs(updated);
      toast({
        title: updated.doubleDateReady
          ? "Double Date Ready saved"
          : "Double Date Ready turned off",
        description:
          "Your preference is saved cleanly in the database for future pair-based discovery.",
        tone: "default",
      });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Crush Lab"
        subtitle="Playful, privacy-conscious campus discovery: ranked Daily Crushes, photo-hidden Blind Match, rate-limited First Move notes, and Double Date prep."
        rightSlot={
          streak ? (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
              <Flame
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold text-[var(--text-primary)]">
                  {streak.currentStreak} day streak
                </p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  Optional • {streak.weeklyCheckins} check-ins
                </p>
              </div>
            </div>
          ) : null
        }
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : (
        <Tabs defaultValue="daily" className="space-y-5">
          <TabsList className="flex-wrap">
            <TabsTrigger value="daily">Daily Crush</TabsTrigger>
            <TabsTrigger value="blind">
              Blind Match ({blind?.sessions.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="first-move">
              First Move ({inbox?.received.filter((c) => c.status === "pending").length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="double-date">Double Date &amp; Vibe</TabsTrigger>
          </TabsList>

          {/* A. Daily Crush */}
          <TabsContent value="daily" className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-secondary)]">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-lavender)]"
                aria-hidden="true"
              />
              <span>
                {dailyBatch?.rankingBasis ??
                  "Daily Crushes are selected deterministically by shared interests, intentions, hobbies, and prompts — never fabricated random luck."}
              </span>
            </div>

            {!dailyBatch?.eligible ? (
              <EmptyState
                icon={WandSparkles}
                title="Enable 18+ Dating Discovery to unlock Daily Crushes"
                description="Visit Dating Preferences to opt in to 18+ discovery."
                action={
                  <Button asChild>
                    <Link href={SITE_CONFIG.routes.datingPreferences}>
                      Configure Preferences
                    </Link>
                  </Button>
                }
              />
            ) : dailyBatch.items.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No fresh Daily Crushes available right now"
                description="You have reviewed everyone matching your current filters."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {dailyBatch.items.map((cand) => (
                  <Card
                    key={cand.userId}
                    className="flex flex-col justify-between gap-4 border-[var(--border-romantic)]/60 p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            src={cand.avatarUrl}
                            alt={cand.displayName}
                            initials={cand.initials}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                              {cand.displayName}
                              {cand.age ? `, ${cand.age}` : ""}
                            </h3>
                            <p className="truncate text-xs text-[var(--text-muted)]">
                              @{cand.username}
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            href={`${SITE_CONFIG.routes.discoverProfile}/${cand.username}`}
                          >
                            <User className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View</span>
                          </Link>
                        </Button>
                      </div>

                      <div className="rounded-xl border border-[var(--border-romantic)]/50 bg-[var(--bg-burgundy-tint)]/50 px-3 py-2 text-xs text-[var(--accent-rose)]">
                        {formatCompatibilityHeadline(cand)}
                      </div>

                      {cand.bio ? (
                        <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {cand.bio}
                        </p>
                      ) : null}

                      {cand.sharedInterests.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {cand.sharedInterests.slice(0, 4).map((tag) => (
                            <Badge key={tag} variant="romantic">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleDailyAction(cand, "like")}
                      >
                        <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Like</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleDailyAction(cand, "secret")}
                      >
                        <HeartHandshake
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Secret</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setFirstMoveTarget(cand)}
                      >
                        <MessageSquarePlus
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Note</span>
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* B. Blind Match (Photos & Identities Hidden Until Mutual Consent) */}
          <TabsContent value="blind" className="space-y-5">
            <Card className="space-y-4 border-[var(--border-romantic)] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                    <EyeOff
                      className="h-4 w-4 text-[var(--accent-rose)]"
                      aria-hidden="true"
                    />
                    <span>Prompt-First Blind Match</span>
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Profile photos, display names, and usernames stay strictly
                    hidden until both participants choose to reveal.
                  </p>
                </div>
                <Badge variant="violet">Mutual Consent Reveal</Badge>
              </div>

              <form onSubmit={handleStartBlindSession} className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {BLIND_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setBlindPrompt(q)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] ${
                        blindPrompt === q
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <Textarea
                  value={blindAnswer}
                  onChange={(e) => setBlindAnswer(e.target.value)}
                  rows={2}
                  maxLength={320}
                  placeholder="Write your prompt answer to enter a mystery Blind Match round..."
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {blind?.hasEligibleCandidate
                      ? "Eligible mystery partners are ready."
                      : "New mystery rounds appear as eligible peers join."}
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={busy || !blind?.hasEligibleCandidate}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Enter Blind Match</span>
                  </Button>
                </div>
              </form>
            </Card>

            {blind && blind.sessions.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {blind.sessions.map((session) => (
                  <Card key={session.sessionId} className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {session.revealedProfile
                          ? session.revealedProfile.displayName
                          : session.mysteryAlias}
                      </span>
                      <Badge
                        variant={
                          session.status === "revealed" ? "romantic" : "default"
                        }
                      >
                        {session.sharedInterestsCount} shared interests
                      </Badge>
                    </div>

                    <p className="text-xs font-medium text-[var(--accent-lavender)]">
                      &ldquo;{session.promptQuestion}&rdquo;
                    </p>

                    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                      <p>
                        <span className="font-semibold text-[var(--text-primary)]">
                          Your answer:{" "}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {session.myAnswer ?? "Waiting for your reply"}
                        </span>
                      </p>
                      <p>
                        <span className="font-semibold text-[var(--text-primary)]">
                          Their answer:{" "}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {session.partnerAnswer ??
                            "Waiting for their answer"}
                        </span>
                      </p>
                    </div>

                    {!session.myAnswer && session.status === "active" ? (
                      <div className="flex gap-2">
                        <Textarea
                          rows={2}
                          value={replyBySession[session.sessionId] ?? ""}
                          onChange={(e) =>
                            setReplyBySession((prev) => ({
                              ...prev,
                              [session.sessionId]: e.target.value,
                            }))
                          }
                          placeholder="Answer this blind prompt..."
                        />
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void handleAnswerExistingBlind(
                              session.sessionId,
                              session.promptQuestion,
                            )
                          }
                        >
                          Reply
                        </Button>
                      </div>
                    ) : null}

                    {session.revealedProfile ? (
                      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 p-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={session.revealedProfile.avatarUrl}
                            alt={session.revealedProfile.displayName}
                            initials={session.revealedProfile.initials}
                            size="sm"
                          />
                          <div>
                            <p className="text-xs font-bold text-[var(--text-primary)]">
                              @{session.revealedProfile.username}
                            </p>
                            <p className="text-[11px] text-[var(--accent-rose)]">
                              Mutually Revealed!
                            </p>
                          </div>
                        </div>
                        <Button variant="secondary" size="sm" asChild>
                          <Link
                            href={`${SITE_CONFIG.routes.discoverProfile}/${session.revealedProfile.username}`}
                          >
                            View Profile
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {session.myConsent
                            ? "You consented to reveal — waiting for match"
                            : "Ready to reveal photos if both agree?"}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void handleBlindConsent(session.sessionId, false)
                            }
                          >
                            Pass
                          </Button>
                          {!session.myConsent ? (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void handleBlindConsent(session.sessionId, true)
                              }
                            >
                              Consent to Reveal
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            ) : null}
          </TabsContent>

          {/* D. First Move Inbox & Sent */}
          <TabsContent value="first-move" className="space-y-4">
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  First Move Compliments
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Thoughtful icebreakers are capped at {inbox?.dailyLimit ?? 5}{" "}
                  per 24 hours. Accept to match or dismiss cleanly.
                </p>
              </div>
              <Badge variant="romantic">
                {inbox?.remainingToday ?? 5} remaining today
              </Badge>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="space-y-3 p-5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Received Notes ({inbox?.received.length ?? 0})
                </h3>
                {inbox && inbox.received.length > 0 ? (
                  <div className="space-y-3">
                    {inbox.received.map((item) => (
                      <div
                        key={item.id}
                        className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              src={item.profile.avatarUrl}
                              alt={item.profile.displayName}
                              initials={item.profile.initials}
                              size="sm"
                            />
                            <div>
                              <p className="text-xs font-bold text-[var(--text-primary)]">
                                {item.profile.displayName}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                @{item.profile.username}
                              </p>
                            </div>
                          </div>
                          <Badge variant="default">{item.status}</Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          &ldquo;{item.message}&rdquo;
                        </p>
                        {item.status === "pending" ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void handleComplimentDecision(
                                  item.id,
                                  "dismiss",
                                )
                              }
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Dismiss</span>
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void handleComplimentDecision(item.id, "accept")
                              }
                            >
                              <Check
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Accept &amp; Match</span>
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    No First Move compliments received yet.
                  </p>
                )}
              </Card>

              <Card className="space-y-3 p-5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Sent Notes ({inbox?.sent.length ?? 0})
                </h3>
                {inbox && inbox.sent.length > 0 ? (
                  <div className="space-y-3">
                    {inbox.sent.map((item) => (
                      <div
                        key={item.id}
                        className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            To {item.profile.displayName} (@
                            {item.profile.username})
                          </span>
                          <Badge
                            variant={
                              item.status === "accepted"
                                ? "romantic"
                                : "default"
                            }
                          >
                            {item.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          &ldquo;{item.message}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Tap Note on any Daily Crush or Discover profile to send a
                    First Move compliment.
                  </p>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* E. Double Date Ready & Vibe Compatibility */}
          <TabsContent value="double-date" className="grid gap-5 md:grid-cols-2">
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Users
                  className="h-5 w-5 text-[var(--accent-rose)]"
                  aria-hidden="true"
                />
                <span>Double Date Ready</span>
                <Badge variant="violet">Model &amp; UI Ready</Badge>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Prepare your profile for future pair-based double-date campus
                outings with a trusted friend. Group matchmaking backend
                launches in an upcoming phase — toggling here saves your
                real opt-in flag cleanly in PostgreSQL without fabricating
                pair recommendations.
              </p>
              <Button
                variant={prefs?.doubleDateReady ? "secondary" : "primary"}
                disabled={busy || !prefs}
                onClick={() => void handleToggleDoubleDate()}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {prefs?.doubleDateReady
                    ? "Double Date Ready: Active (Click to Turn Off)"
                    : "Mark Profile Double Date Ready"}
                </span>
              </Button>
            </Card>

            <Card className="space-y-3 p-5">
              <div className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Sparkles
                  className="h-5 w-5 text-[var(--accent-lavender)]"
                  aria-hidden="true"
                />
                <span>How Vibe Compatibility Works</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Every Discover card and Daily Crush score uses five transparent
                server-side signals rather than opaque black-box guesses:
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• 35% Shared interests &amp; hobbies</li>
                <li>• 25% Similar relationship intentions</li>
                <li>• 15% Daily rhythm &amp; lifestyle alignment</li>
                <li>• 15% Answered profile prompts ready to chat about</li>
                <li>• 10% Optional campus or graduation-cohort overlap</li>
              </ul>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <FirstMoveDialog
        open={Boolean(firstMoveTarget)}
        onOpenChange={(open) => {
          if (!open) setFirstMoveTarget(null);
        }}
        candidate={firstMoveTarget}
        contextSource="crush_lab"
        onSuccess={() => void loadCrushLab()}
      />

      <MatchCelebrationModal
        open={Boolean(celebrationProfile)}
        onOpenChange={(open) => {
          if (!open) setCelebrationProfile(null);
        }}
        matchedProfile={celebrationProfile}
        matchSource={celebrationSource}
      />
    </div>
  );
}

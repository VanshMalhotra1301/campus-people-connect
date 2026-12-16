"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Flag,
  GraduationCap,
  Heart,
  HeartHandshake,
  MessageCircle,
  MessageSquarePlus,
  Music,
  ShieldBan,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { VybeAvatarArtwork } from "@/components/branding/vybe-avatar";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { messagingService } from "@/services/messaging/messaging.service";
import type {
  DatingCandidateCard,
  DatingProfileDetailResult,
  MatchSource,
  SwipeActionType,
} from "@/types";

export function DatingProfileView({ username }: { username: string }) {
  const router = useRouter();
  const { account, toggleBlockUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [detail, setDetail] = React.useState<DatingProfileDetailResult | null>(
    null,
  );
  const [busy, setBusy] = React.useState(false);

  const [celebrationProfile, setCelebrationProfile] =
    React.useState<DatingCandidateCard | null>(null);
  const [celebrationSource, setCelebrationSource] =
    React.useState<MatchSource>("swipe");
  const [firstMoveOpen, setFirstMoveOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);

  const fetchDetail = React.useCallback(async () => {
    try {
      const res = await datingService.getProfileByUsername(username);
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [username]);

  React.useEffect(() => {
    let active = true;
    datingService
      .getProfileByUsername(username)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setDetail(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  const avatarMeta = React.useMemo(
    () =>
      parseVybeAvatarToken(
        detail?.profile.avatarUrl,
        detail?.profile.username ?? username,
      ),
    [detail?.profile.avatarUrl, detail?.profile.username, username],
  );

  const handleAction = async (action: SwipeActionType) => {
    if (!detail || busy) return;
    setBusy(true);
    try {
      const res = await datingService.swipe(detail.profile.userId, action);
      if (res.matched) {
        setCelebrationProfile(res.matchedProfile ?? detail.profile);
        setCelebrationSource(res.matchSource ?? "swipe");
      } else {
        toast({
          title:
            action === "super_like"
              ? `Super Liked ${detail.profile.displayName}`
              : action === "like"
                ? `Liked ${detail.profile.displayName}`
                : `Passed on ${detail.profile.displayName}`,
          description: "Your choice has been saved.",
          tone: action === "pass" ? "default" : "romance",
        });
      }
      await fetchDetail();
    } catch (err) {
      toast({
        title: "Action could not be completed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSecretToggle = async () => {
    if (!detail || busy) return;
    setBusy(true);
    try {
      if (detail.hasSecretCrushSent && !detail.isMatched) {
        await datingService.removeSecretLike(detail.profile.userId);
        toast({
          title: "Secret Crush withdrawn",
          description: "Pending secret crush removed cleanly.",
          tone: "default",
        });
      } else {
        const res = await datingService.sendSecretLike(detail.profile.userId);
        if (res.matched) {
          setCelebrationProfile(res.matchedProfile ?? detail.profile);
          setCelebrationSource("secret_crush");
        } else {
          toast({
            title: "Secret Crush sent privately",
            description:
              "Only mutual crushes ever trigger a reveal on both profiles.",
            tone: "romance",
          });
        }
      }
      await fetchDetail();
    } catch (err) {
      toast({
        title: "Secret Crush error",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async () => {
    if (!account?.id || !detail) return;
    try {
      await toggleBlockUser(detail.profile.userId);
      toast({
        title: `Blocked @${detail.profile.username}`,
        description: "They are hidden from discovery and matches.",
        tone: "default",
      });
      router.push(SITE_CONFIG.routes.discover);
    } catch (err) {
      toast({
        title: "Block failed",
        description: err instanceof Error ? err.message : "Try again later.",
        tone: "default",
      });
    }
  };

  return (
    <div className="space-y-6">
      <DatingSubnav
        title={
          detail?.profile
            ? `${detail.profile.displayName}`
            : "Dating Profile"
        }
        subtitle="Viewing privacy-respecting dating details. Emails, exact dates of birth, and private preferences are never exposed."
        rightSlot={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.discover}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Discover</span>
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : !detail ? (
        <EmptyState
          icon={Sparkles}
          title="Profile unavailable"
          description="This profile may be hidden by privacy settings or unavailable."
          action={
            <Button asChild>
              <Link href={SITE_CONFIG.routes.discover}>Return to Discover</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          {/* Avatar Medallion & Quick Actions */}
          <div className="space-y-4">
            <Card className="overflow-hidden border-[var(--border-romantic)]">
              <div
                style={{ backgroundImage: avatarMeta.paletteConfig.gradientCss }}
                className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center text-white"
              >
                <div className="h-32 w-32 overflow-hidden rounded-3xl border-2 border-white/25 shadow-2xl text-4xl">
                  <VybeAvatarArtwork
                    token={detail.profile.avatarUrl}
                    initials={detail.profile.initials}
                    seed={detail.profile.username}
                  />
                </div>
                <div>
                  <p className="text-lg font-bold">
                    {detail.profile.displayName}
                    {detail.profile.age ? `, ${detail.profile.age}` : ""}
                  </p>
                  <p className="text-xs text-white/80">
                    @{detail.profile.username}
                  </p>
                </div>
              </div>
            </Card>

            {!detail.isOwnProfile ? (
              <Card className="space-y-3 p-4">
                {detail.isMatched ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="romantic">Matched on VYBE</Badge>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy || !detail.matchId}
                      onClick={async () => {
                        if (!detail.matchId) return;
                        setBusy(true);
                        try {
                          const convId =
                            await messagingService.openMatchConversation(
                              detail.matchId,
                            );
                          router.push(`${SITE_CONFIG.routes.messages}/${convId}`);
                        } catch (err) {
                          toast({
                            title: "Could not open conversation",
                            description:
                              err instanceof Error
                                ? err.message
                                : "Try again later.",
                            tone: "default",
                          });
                          setBusy(false);
                        }
                      }}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Message</span>
                    </Button>
                  </div>
                ) : detail.datingEligibleTarget ? (
                  <div className="flex flex-wrap gap-2">
                    {!detail.mySwipeAction ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleAction("pass")}
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          <span>Pass</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleAction("super_like")}
                        >
                          <Star className="h-4 w-4" aria-hidden="true" />
                          <span>Super Like</span>
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleAction("like")}
                        >
                          <Heart className="h-4 w-4" aria-hidden="true" />
                          <span>Like</span>
                        </Button>
                      </>
                    ) : (
                      <Badge variant="violet">
                        You already {detail.mySwipeAction.replace("_", " ")}d
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleSecretToggle()}
                    >
                      <HeartHandshake
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                      <span>
                        {detail.hasSecretCrushSent
                          ? "Secret Crush Sent"
                          : "Secret Crush"}
                      </span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFirstMoveOpen(true)}
                    >
                      <MessageSquarePlus
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                      <span>First Move</span>
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    This profile is currently social-only and not active in 18+
                    dating discovery.
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Report profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBlock()}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-muted)] hover:text-red-300"
                  >
                    <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Block user</span>
                  </button>
                </div>
              </Card>
            ) : null}
          </div>

          {/* Right Info Details */}
          <div className="space-y-4">
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                  {detail.profile.displayName}
                  {detail.profile.age ? `, ${detail.profile.age}` : ""}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  @{detail.profile.username}
                  {detail.profile.pronouns
                    ? ` • ${detail.profile.pronouns}`
                    : ""}
                  {detail.profile.gender ? ` • ${detail.profile.gender}` : ""}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-rose)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{formatCompatibilityHeadline(detail.profile)}</span>
                </p>
                {detail.profile.signals.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detail.profile.signals.map((sig) => (
                      <Badge key={sig.label} variant="violet">
                        {sig.label}: {sig.detail}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              {detail.profile.bio ? (
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {detail.profile.bio}
                </p>
              ) : null}

              {detail.profile.college?.universityName ||
              detail.profile.college?.collegeName ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                  <GraduationCap
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {detail.profile.college.collegeName ||
                        detail.profile.college.universityName}
                    </p>
                    <p className="text-[var(--text-muted)]">
                      {[
                        detail.profile.college.degree,
                        detail.profile.college.department,
                        detail.profile.college.graduationYear
                          ? `Class of ${detail.profile.college.graduationYear}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "Student community member"}
                    </p>
                  </div>
                </div>
              ) : null}

              {detail.profile.relationshipIntentions.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Looking For
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.profile.relationshipIntentions.map((intent) => (
                      <Badge key={intent} variant="romantic">
                        {intent}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {detail.profile.interests.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.profile.interests.map((interest) => (
                      <Badge
                        key={interest}
                        variant={
                          detail.profile.sharedInterests.includes(interest)
                            ? "romantic"
                            : "default"
                        }
                      >
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {Object.values(detail.profile.personality).some(Boolean) ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Personality Rhythm
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(detail.profile.personality).map(
                      ([k, v]) =>
                        v ? (
                          <Badge key={k} variant="violet">
                            {v}
                          </Badge>
                        ) : null,
                    )}
                  </div>
                </div>
              ) : null}

              {detail.profile.pinnedSong ? (
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
                  <Music
                    className="h-4 w-4 text-[var(--accent-rose)]"
                    aria-hidden="true"
                  />
                  <span>Pinned Song: {detail.profile.pinnedSong}</span>
                </div>
              ) : null}
            </Card>

            {detail.profile.prompts.map((prompt) => (
              <Card key={prompt.id} className="space-y-1.5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-lavender)]">
                  {prompt.question}
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                  {prompt.answer}
                </p>
              </Card>
            ))}
          </div>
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
        open={firstMoveOpen}
        onOpenChange={setFirstMoveOpen}
        candidate={detail?.profile ?? null}
        contextSource="profile"
      />

      {detail ? (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          targetType="profile"
          targetId={detail.profile.userId}
          targetLabel={`@${detail.profile.username}`}
        />
      ) : null}
    </div>
  );
}

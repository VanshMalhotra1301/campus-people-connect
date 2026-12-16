"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Lock,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";
import {
  computeStoryRemainingLabel,
  getStoryBgGradientClass,
  getStoryFontClass,
  STORY_BG_STYLES,
  STORY_FONT_STYLES,
  STORY_KINDS,
} from "@/lib/validation/social";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { socialService } from "@/services/social/social.service";
import type {
  StoryAnalyticsView,
  StoryAuthorGroup,
  StoryBgStyle,
  StoryFontStyle,
  StoryKind,
  StoryTextAlign,
  StoryVisibility,
} from "@/types";

const QUICK_STORY_REACTIONS = ["❤️", "🔥", "😂", "😍", "✨"];
const STORY_EMOJI_ACCENTS = ["✨", "💜", "🔥", "☕", "🎧", "🌙", "📚", "💫"];

export function StoriesView() {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [groups, setGroups] = React.useState<StoryAuthorGroup[]>([]);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [activeAuthorIndex, setActiveAuthorIndex] = React.useState<number>(0);
  const [activeSlideIndex, setActiveSlideIndex] = React.useState<number>(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [progressPct, setProgressPct] = React.useState(0);

  // Composer Modal state
  const [composeOpen, setComposeOpen] = React.useState(
    () => searchParams.get("compose") === "1",
  );
  const [textContent, setTextContent] = React.useState("");
  const [storyKind, setStoryKind] = React.useState<StoryKind>("thought");
  const [emojiAccent, setEmojiAccent] = React.useState<string>("✨");
  const [bgStyle, setBgStyle] = React.useState<StoryBgStyle>("midnight-plum");
  const [fontStyle, setFontStyle] = React.useState<StoryFontStyle>("sans");
  const [textAlign, setTextAlign] = React.useState<StoryTextAlign>("center");
  const [visibility, setVisibility] =
    React.useState<StoryVisibility>("everyone");
  const [expiresHours, setExpiresHours] = React.useState<number>(24);
  const [publishing, setPublishing] = React.useState(false);

  // Reply, Viewers Drawer & Report state
  const [replyText, setReplyText] = React.useState("");
  const [replyBusy, setReplyBusy] = React.useState(false);
  const [analyticsOpen, setAnalyticsOpen] = React.useState(false);
  const [analyticsLoading, setAnalyticsLoading] = React.useState(false);
  const [analytics, setAnalytics] = React.useState<StoryAnalyticsView | null>(
    null,
  );
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(
    null,
  );

  const viewedSetRef = React.useRef<Set<string>>(new Set());

  const currentKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${refreshTick}`
      : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  const loadTray = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentKey) return;
    let active = true;
    const requestedUser = searchParams.get("user");
    socialService
      .getActiveStoriesTray()
      .then((tray) => {
        if (!active) return;
        setGroups(tray);
        if (requestedUser) {
          const idx = tray.findIndex((g) => g.userId === requestedUser);
          if (idx >= 0) {
            setActiveAuthorIndex(idx);
            setActiveSlideIndex(0);
          }
        }
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (!active) return;
        setGroups([]);
        setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, searchParams]);

  const activeGroup = groups[activeAuthorIndex] ?? null;
  const activeSlide =
    activeGroup?.stories[activeSlideIndex] ?? activeGroup?.stories[0] ?? null;
  const isOwnActive = Boolean(
    activeSlide && session && activeSlide.userId === session.userId,
  );

  // Record view whenever active slide changes
  React.useEffect(() => {
    if (
      backendMode !== "supabase" ||
      !activeSlide ||
      viewedSetRef.current.has(activeSlide.id)
    ) {
      return;
    }
    viewedSetRef.current.add(activeSlide.id);
    void socialService.markStoryViewed(activeSlide.id).catch(() => {});
  }, [backendMode, activeSlide]);

  const handleNext = React.useCallback(() => {
    setProgressPct(0);
    if (!activeGroup) return;
    if (activeSlideIndex < activeGroup.stories.length - 1) {
      setActiveSlideIndex((prev) => prev + 1);
      return;
    }
    if (activeAuthorIndex < groups.length - 1) {
      setActiveAuthorIndex((prev) => prev + 1);
      setActiveSlideIndex(0);
      return;
    }
    setActiveAuthorIndex(0);
    setActiveSlideIndex(0);
  }, [activeAuthorIndex, activeGroup, activeSlideIndex, groups.length]);

  const handlePrev = React.useCallback(() => {
    setProgressPct(0);
    if (!activeGroup) return;
    if (activeSlideIndex > 0) {
      setActiveSlideIndex((prev) => prev - 1);
      return;
    }
    if (activeAuthorIndex > 0) {
      const prevIdx = activeAuthorIndex - 1;
      const prevGroup = groups[prevIdx];
      setActiveAuthorIndex(prevIdx);
      setActiveSlideIndex(Math.max(0, (prevGroup?.stories.length ?? 1) - 1));
    }
  }, [activeAuthorIndex, activeGroup, activeSlideIndex, groups]);

  // Animated progress bar timer (paused while modal/analytics open or manually paused)
  React.useEffect(() => {
    if (!activeSlide || isPaused || composeOpen || analyticsOpen || reportTargetId) {
      return;
    }
    const interval = window.setInterval(() => {
      setProgressPct((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 2;
      });
    }, 120);
    return () => window.clearInterval(interval);
  }, [
    activeSlide,
    analyticsOpen,
    composeOpen,
    handleNext,
    isPaused,
    reportTargetId,
  ]);

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishing) return;
    setPublishing(true);
    try {
      await socialService.createTextStory({
        textContent,
        storyKind,
        emojiAccent: emojiAccent || null,
        bgStyle,
        fontStyle,
        textAlign,
        visibility,
        expiresHours,
      });
      toast({
        title: "Text story published",
        description: `Expires automatically in ${expiresHours}h.`,
        tone: "romance",
      });
      setTextContent("");
      setComposeOpen(false);
      await loadTray();
      setActiveAuthorIndex(0);
      setActiveSlideIndex(0);
      setProgressPct(0);
    } catch (error) {
      toast({
        title: "Could not publish story",
        description:
          error instanceof Error ? error.message : "Check story details.",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleReact = async (reaction: string) => {
    if (!activeSlide) return;
    try {
      await socialService.reactToStory(activeSlide.id, reaction);
      setGroups((prev) =>
        prev.map((group) => ({
          ...group,
          stories: group.stories.map((slide) =>
            slide.id === activeSlide.id
              ? { ...slide, myReaction: reaction }
              : slide,
          ),
        })),
      );
      toast({ title: `Reacted ${reaction}` });
    } catch (error) {
      toast({
        title: "Reaction failed",
        description: error instanceof Error ? error.message : "Please retry.",
      });
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlide || !replyText.trim() || replyBusy) return;
    setReplyBusy(true);
    try {
      await socialService.replyToStory(activeSlide.id, replyText);
      setReplyText("");
      toast({
        title: "Story reply sent",
        description: `Only ${activeGroup?.displayName ?? "the author"} sees your reply.`,
        tone: "romance",
      });
    } catch (error) {
      toast({
        title: "Could not reply",
        description: error instanceof Error ? error.message : "Please retry.",
      });
    } finally {
      setReplyBusy(false);
    }
  };

  const handleOpenAnalytics = async () => {
    if (!activeSlide || !isOwnActive) return;
    setAnalyticsOpen(true);
    setAnalyticsLoading(true);
    try {
      const data = await socialService.getStoryViewers(activeSlide.id);
      setAnalytics(data);
    } catch (error) {
      toast({
        title: "Viewer list unavailable",
        description: error instanceof Error ? error.message : "Try again.",
      });
      setAnalyticsOpen(false);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleDeleteOwnStory = async () => {
    if (!activeSlide || !isOwnActive) return;
    try {
      await socialService.deleteStory(activeSlide.id);
      toast({ title: "Story removed" });
      await loadTray();
      setActiveSlideIndex(0);
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <Card variant="romance" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="romantic">24h Text-Only Stories</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              Campus Stories
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Share temporary thoughts, moods, questions, or quotes styled in gradients and typography.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" asChild>
              <Link href={SITE_CONFIG.routes.followerSettings}>
                <Users className="h-4 w-4" aria-hidden="true" />
                Close Friends
              </Link>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => setComposeOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Post Text Story
            </Button>
          </div>
        </div>
      </Card>

      {/* Author Tray */}
      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          <Skeleton className="h-24 w-20 rounded-2xl" />
          <Skeleton className="h-24 w-20 rounded-2xl" />
          <Skeleton className="h-24 w-20 rounded-2xl" />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          badgeLabel="Text-First Stories"
          title="No active campus stories right now"
          description="Stories automatically expire after 24 hours. Share a thought, current mood, or late-night question to kick off the tray."
          action={
            <Button variant="primary" onClick={() => setComposeOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Text Story
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Tray List */}
          <Card className="p-3.5">
            <p className="mb-2.5 px-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Story Tray ({groups.length})
            </p>
            <div className="flex gap-2 overflow-x-auto lg:flex-col vybe-scroll">
              {groups.map((group, idx) => {
                const isSelected = idx === activeAuthorIndex;
                return (
                  <button
                    key={group.userId}
                    type="button"
                    onClick={() => {
                      setActiveAuthorIndex(idx);
                      setActiveSlideIndex(0);
                      setProgressPct(0);
                    }}
                    className={cn(
                      "flex shrink-0 cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left transition-all",
                      isSelected
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]"
                        : "border-transparent bg-[var(--bg-surface)]/70 hover:border-[var(--border-subtle)]",
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-full p-[2px]",
                        group.hasUnseen
                          ? "bg-gradient-to-tr from-[var(--accent-coral)] via-[var(--accent-rose)] to-[var(--accent-violet)]"
                          : "bg-[var(--border-strong)]",
                      )}
                    >
                      <Avatar
                        src={group.avatarPath ?? undefined}
                        alt={group.displayName}
                        initials={getInitials(group.displayName)}
                        size="sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {group.isOwn ? "Your Story" : group.displayName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {group.stories.length} slide
                        {group.stories.length === 1 ? "" : "s"} •{" "}
                        {formatRelativeLabel(group.latestAt)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Interactive Full-Height Gradient Story Card Viewer */}
          {activeGroup && activeSlide ? (
            <div className="mx-auto w-full max-w-lg">
              <div
                className={cn(
                  "relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[2rem] border border-[var(--border-romantic)] bg-gradient-to-br p-6 text-white shadow-[var(--shadow-lg)]",
                  getStoryBgGradientClass(activeSlide.bgStyle),
                )}
              >
                {/* Decorative soft glow accents */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-[var(--accent-rose)]/20 blur-3xl"
                />

                {/* Top progress bars & Author header */}
                <div className="relative z-10 space-y-3">
                  <div className="flex gap-1.5">
                    {activeGroup.stories.map((slide, sIdx) => {
                      const fill =
                        sIdx < activeSlideIndex
                          ? 100
                          : sIdx === activeSlideIndex
                            ? progressPct
                            : 0;
                      return (
                        <div
                          key={slide.id}
                          className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                        >
                          <div
                            className="h-full rounded-full bg-white transition-all duration-100"
                            style={{ width: `${fill}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`${SITE_CONFIG.routes.profile}/${activeGroup.username}`}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      <Avatar
                        src={activeGroup.avatarPath ?? undefined}
                        alt={activeGroup.displayName}
                        initials={getInitials(activeGroup.displayName)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold">
                            {activeGroup.displayName}
                          </span>
                          {activeSlide.visibility === "close_friends" ? (
                            <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                              Close Friends
                            </span>
                          ) : activeSlide.visibility === "followers" ? (
                            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                              Followers
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-white/75">
                          @{activeGroup.username} •{" "}
                          {formatRelativeLabel(activeSlide.createdAt)} •{" "}
                          {computeStoryRemainingLabel(activeSlide.expiresAt).label}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1">
                      <IconButton
                        label={isPaused ? "Resume story timer" : "Pause story timer"}
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsPaused((p) => !p)}
                        className="text-white hover:bg-white/15"
                      >
                        {isPaused ? (
                          <Play className="h-4 w-4" />
                        ) : (
                          <Pause className="h-4 w-4" />
                        )}
                      </IconButton>

                      {isOwnActive ? (
                        <IconButton
                          label="Delete own story"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDeleteOwnStory()}
                          className="text-rose-200 hover:bg-white/15"
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      ) : (
                        <IconButton
                          label="Report story"
                          variant="ghost"
                          size="sm"
                          onClick={() => setReportTargetId(activeSlide.id)}
                          className="text-white/80 hover:bg-white/15"
                        >
                          <Flag className="h-4 w-4" />
                        </IconButton>
                      )}
                    </div>
                  </div>
                </div>

                {/* Main Typography Story Body */}
                <div className="relative z-10 my-auto py-8">
                  <div
                    className={cn(
                      "flex flex-col gap-3",
                      activeSlide.textAlign === "center"
                        ? "items-center text-center"
                        : "items-start text-left",
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                      {activeSlide.emojiAccent ? (
                        <span>{activeSlide.emojiAccent}</span>
                      ) : null}
                      {activeSlide.storyKind}
                    </span>

                    <p
                      className={cn(
                        "max-w-md whitespace-pre-wrap text-xl leading-relaxed text-white sm:text-2xl",
                        getStoryFontClass(activeSlide.fontStyle),
                      )}
                    >
                      {activeSlide.textContent}
                    </p>
                  </div>
                </div>

                {/* Prev / Next Navigation + Bottom Interaction Bar */}
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {isOwnActive ? (
                    <div className="flex items-center justify-between rounded-2xl border border-white/20 bg-black/25 px-4 py-2.5 text-xs">
                      <span className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-[var(--accent-rose)]" />
                        {activeSlide.viewsCount ?? 0} views •{" "}
                        {activeSlide.reactionsCount ?? 0} reactions •{" "}
                        {activeSlide.repliesCount ?? 0} replies
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleOpenAnalytics()}
                        className="cursor-pointer font-semibold text-rose-200 hover:underline"
                      >
                        Seen By
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-2xl border border-white/15 bg-black/30 p-3">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-white/75">
                          Quick react:
                        </span>
                        <div className="flex items-center gap-1.5">
                          {QUICK_STORY_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => void handleReact(emoji)}
                              className={cn(
                                "cursor-pointer rounded-full px-2 py-1 text-sm transition-transform hover:scale-110",
                                activeSlide.myReaction === emoji
                                  ? "bg-white/25 ring-1 ring-white"
                                  : "bg-white/10",
                              )}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                      <form
                        onSubmit={handleReply}
                        className="flex items-center gap-2"
                      >
                        <Input
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Reply privately to ${activeGroup.displayName.split(" ")[0]}...`}
                          className="h-9 border-white/20 bg-white/10 text-xs text-white placeholder:text-white/60"
                          maxLength={360}
                        />
                        <IconButton
                          label="Send reply"
                          type="submit"
                          variant="romantic"
                          size="sm"
                          disabled={!replyText.trim() || replyBusy}
                        >
                          <Send className="h-3.5 w-3.5" />
                        </IconButton>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Compose Text Story Modal */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl vybe-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-rose)]" />
              Create Text Story
            </DialogTitle>
            <DialogDescription>
              Design a gradient text update without uploading images or media.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePublishStory} className="mt-2 space-y-4">
            {/* Live Preview */}
            <div
              className={cn(
                "flex min-h-[170px] flex-col justify-center rounded-3xl bg-gradient-to-br p-5 text-white",
                getStoryBgGradientClass(bgStyle),
                textAlign === "center"
                  ? "items-center text-center"
                  : "items-start text-left",
              )}
            >
              <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {emojiAccent} {storyKind}
              </span>
              <p
                className={cn(
                  "max-w-md whitespace-pre-wrap text-lg",
                  getStoryFontClass(fontStyle),
                )}
              >
                {textContent.trim() ||
                  "Your text story preview will appear here..."}
              </p>
            </div>

            {/* Kind pills */}
            <div className="flex flex-wrap gap-1.5">
              {STORY_KINDS.map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => setStoryKind(kind.id)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
                    storyKind === kind.id
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                  )}
                >
                  {kind.label}
                </button>
              ))}
            </div>

            <Textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder={
                STORY_KINDS.find((k) => k.id === storyKind)?.placeholder
              }
              maxLength={380}
              rows={3}
            />

            {/* Gradient, Font, Emoji, Alignment Controls */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  Gradient Theme
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STORY_BG_STYLES.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      title={bg.label}
                      onClick={() => setBgStyle(bg.id)}
                      className={cn(
                        "h-7 w-7 cursor-pointer rounded-full bg-gradient-to-br border-2",
                        bg.gradientClass,
                        bgStyle === bg.id
                          ? "border-white scale-110"
                          : "border-transparent",
                      )}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  Accent Emoji
                </p>
                <div className="flex flex-wrap gap-1">
                  {STORY_EMOJI_ACCENTS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmojiAccent(em)}
                      className={cn(
                        "cursor-pointer rounded-lg px-2 py-1 text-sm",
                        emojiAccent === em
                          ? "bg-[var(--bg-burgundy-tint)] ring-1 ring-[var(--accent-rose)]"
                          : "bg-[var(--bg-surface)]",
                      )}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {STORY_FONT_STYLES.map((ft) => (
                  <button
                    key={ft.id}
                    type="button"
                    onClick={() => setFontStyle(ft.id)}
                    className={cn(
                      "cursor-pointer rounded-xl border px-2.5 py-1 text-xs",
                      fontStyle === ft.id
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] text-[var(--text-muted)]",
                    )}
                  >
                    {ft.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <IconButton
                  label="Align left"
                  type="button"
                  size="sm"
                  variant={textAlign === "left" ? "romantic" : "subtle"}
                  onClick={() => setTextAlign("left")}
                >
                  <AlignLeft className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label="Align center"
                  type="button"
                  size="sm"
                  variant={textAlign === "center" ? "romantic" : "subtle"}
                  onClick={() => setTextAlign("center")}
                >
                  <AlignCenter className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>

            {/* Visibility & Expiration */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Lock className="h-3.5 w-3.5" /> Visibility
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "everyone", label: "Public" },
                      { id: "followers", label: "Followers" },
                      { id: "close_friends", label: "Close Friends" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisibility(opt.id)}
                      className={cn(
                        "cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-medium",
                        visibility === opt.id
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)]",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Clock className="h-3.5 w-3.5" /> Expires After
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[6, 12, 24, 48].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setExpiresHours(h)}
                      className={cn(
                        "cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-medium",
                        expiresHours === h
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)]",
                      )}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setComposeOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={publishing}
                disabled={!textContent.trim()}
              >
                Publish Story
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Owner-Only Story Viewer Analytics Drawer */}
      <Dialog open={analyticsOpen} onOpenChange={setAnalyticsOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md vybe-scroll">
          <DialogHeader>
            <DialogTitle>Story Viewers &amp; Replies</DialogTitle>
            <DialogDescription>
              Only you can see who viewed or reacted to your story.
            </DialogDescription>
          </DialogHeader>

          {analyticsLoading ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : analytics ? (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Viewers ({analytics.viewers.length})
                </p>
                {analytics.viewers.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No other views yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {analytics.viewers.map((v) => (
                      <div
                        key={v.viewerId}
                        className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={v.avatarPath ?? undefined}
                            alt={v.displayName}
                            initials={getInitials(v.displayName)}
                            size="sm"
                          />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {v.displayName}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              @{v.username} • {formatRelativeLabel(v.viewedAt)}
                            </p>
                          </div>
                        </div>
                        {v.reaction ? (
                          <Badge variant="romantic">{v.reaction}</Badge>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Private Replies ({analytics.replies.length})
                </p>
                {analytics.replies.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No story replies yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {analytics.replies.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {r.displayName} (@{r.username})
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {formatRelativeLabel(r.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {r.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Report Story Dialog */}
      {reportTargetId ? (
        <ReportDialog
          open={Boolean(reportTargetId)}
          onOpenChange={(open) => {
            if (!open) setReportTargetId(null);
          }}
          targetType="story"
          targetId={reportTargetId}
        />
      ) : null}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Flag,
  Heart,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  Vote,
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SITE_CONFIG } from "@/config/site";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";
import {
  CIRCLE_CATEGORIES,
  getStoryBgGradientClass,
  STORY_BG_STYLES,
} from "@/lib/validation/social";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { supabaseSocialRepository } from "@/repositories/social/supabase-social.repository";
import { socialFeedService } from "@/services/feed/feed.service";
import { socialService } from "@/services/social/social.service";
import type {
  CircleCategory,
  CircleDetailView,
  CircleSummary,
  StoryBgStyle,
} from "@/types";

export function CirclesView() {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [category, setCategory] = React.useState<"All" | CircleCategory>("All");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [circles, setCircles] = React.useState<CircleSummary[]>([]);
  const [listLoadedKey, setListLoadedKey] = React.useState<string | null>(null);
  const [listTick, setListTick] = React.useState(0);

  const [selectedCircleId, setSelectedCircleId] = React.useState<string | null>(
    searchParams.get("circle"),
  );
  const [detail, setDetail] = React.useState<CircleDetailView | null>(null);
  const [detailLoadedKey, setDetailLoadedKey] = React.useState<string | null>(
    null,
  );
  const [detailTick, setDetailTick] = React.useState(0);

  // Create Circle modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [cName, setCName] = React.useState("");
  const [cCategory, setCCategory] = React.useState<CircleCategory>("College Life");
  const [cDesc, setCDesc] = React.useState("");
  const [cRules, setCRules] = React.useState("");
  const [cVisibility, setCVisibility] = React.useState<"public" | "private">(
    "public",
  );
  const [cTheme, setCTheme] = React.useState<StoryBgStyle>("midnight-plum");
  const [creatingCircle, setCreatingCircle] = React.useState(false);

  // Post inside Circle
  const [postText, setPostText] = React.useState("");
  const [includePoll, setIncludePoll] = React.useState(false);
  const [pollQuestion, setPollQuestion] = React.useState("");
  const [pollOptionsText, setPollOptionsText] = React.useState(["", ""]);
  const [posting, setPosting] = React.useState(false);

  // Inline comment inputs per post
  const [commentInputs, setCommentInputs] = React.useState<Record<string, string>>(
    {},
  );
  const [reportTarget, setReportTarget] = React.useState<{
    type: "circle" | "circle_post";
    id: string;
  } | null>(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentListKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${category}:${debouncedSearch}:${listTick}`
      : null;
  const loadingList = Boolean(
    currentListKey && listLoadedKey !== currentListKey,
  );

  const loadCircles = React.useCallback(() => {
    setListTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentListKey) return;
    let active = true;
    const paramId = searchParams.get("circle");
    socialService
      .listCircles(category, debouncedSearch)
      .then((list) => {
        if (!active) return;
        setCircles(list);
        setSelectedCircleId((prev) => {
          if (prev) return prev;
          if (list.length === 0) return null;
          return paramId && list.some((c) => c.id === paramId)
            ? paramId
            : list[0].id;
        });
        setListLoadedKey(currentListKey);
      })
      .catch(() => {
        if (!active) return;
        setCircles([]);
        setListLoadedKey(currentListKey);
      });
    return () => {
      active = false;
    };
  }, [category, currentListKey, debouncedSearch, searchParams]);

  const currentDetailKey =
    backendMode === "supabase" && session && selectedCircleId
      ? `${session.userId}:${selectedCircleId}:${detailTick}`
      : null;
  const loadingDetail = Boolean(
    currentDetailKey && detailLoadedKey !== currentDetailKey,
  );

  const loadCircleDetail = React.useCallback((circleId: string) => {
    setSelectedCircleId(circleId);
    setDetailTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentDetailKey || !selectedCircleId) return;
    let active = true;
    socialService
      .getCircleDetail(selectedCircleId)
      .then((d) => {
        if (!active) return;
        setDetail(d);
        setDetailLoadedKey(currentDetailKey);
      })
      .catch(() => {
        if (!active) return;
        setDetail(null);
        setDetailLoadedKey(currentDetailKey);
      });
    return () => {
      active = false;
    };
  }, [currentDetailKey, selectedCircleId]);

  const handleCreateCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingCircle) return;
    setCreatingCircle(true);
    try {
      const created = await socialService.createCircle({
        name: cName,
        category: cCategory,
        description: cDesc,
        rules: cRules || undefined,
        visibility: cVisibility,
        themeStyle: cTheme,
      });
      toast({
        title: `Created "${created.name}"`,
        description: "Your text-first Campus Circle is live.",
        tone: "romance",
      });
      setCName("");
      setCDesc("");
      setCRules("");
      setCreateOpen(false);
      await loadCircles();
      setSelectedCircleId(created.id);
    } catch (error) {
      toast({
        title: "Could not create circle",
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setCreatingCircle(false);
    }
  };

  const handleJoinOrLeave = async (circleId: string, action: "join" | "leave") => {
    try {
      const res = await socialService.joinOrLeaveCircle(circleId, action);
      toast({
        title:
          action === "leave"
            ? "Left circle"
            : res.status === "pending"
              ? "Join request sent"
              : "Joined circle",
        tone: res.status === "active" ? "romance" : "default",
      });
      await loadCircles();
      if (selectedCircleId === circleId) {
        await loadCircleDetail(circleId);
      }
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleCreateCirclePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || posting) return;
    setPosting(true);
    try {
      const cleanOpts = pollOptionsText.map((s) => s.trim()).filter(Boolean);
      await socialService.createCirclePost({
        circleId: detail.circle.id,
        content: postText,
        pollQuestion:
          includePoll && pollQuestion.trim() && cleanOpts.length >= 2
            ? pollQuestion.trim()
            : undefined,
        pollOptions:
          includePoll && pollQuestion.trim() && cleanOpts.length >= 2
            ? cleanOpts
            : undefined,
      });
      setPostText("");
      setPollQuestion("");
      setPollOptionsText(["", ""]);
      setIncludePoll(false);
      toast({ title: "Posted to circle", tone: "romance" });
      await loadCircleDetail(detail.circle.id);
      await loadCircles();
    } catch (error) {
      toast({
        title: "Post failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setPosting(false);
    }
  };

  const handleToggleReaction = async (postId: string) => {
    if (!detail) return;
    try {
      await socialService.toggleCirclePostReaction(postId, "like");
      await loadCircleDetail(detail.circle.id);
    } catch (error) {
      toast({
        title: "Reaction failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    if (!detail) return;
    try {
      await socialFeedService.castPollVote(pollId, optionId);
      await loadCircleDetail(detail.circle.id);
    } catch (error) {
      toast({
        title: "Vote failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!detail) return;
    const text = (commentInputs[postId] ?? "").trim();
    if (!text) return;
    try {
      await socialService.addCircleComment(postId, text);
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      await loadCircleDetail(detail.circle.id);
    } catch (error) {
      toast({
        title: "Comment failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleModMember = async (
    memberId: string,
    action: "approve" | "remove" | "promote_mod" | "demote_member",
  ) => {
    if (!detail) return;
    try {
      await supabaseSocialRepository.manageCircleMember(
        detail.circle.id,
        memberId,
        action,
      );
      toast({ title: "Circle member updated" });
      await loadCircleDetail(detail.circle.id);
      await loadCircles();
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!detail) return;
    try {
      await socialService.deleteCirclePost(postId);
      toast({ title: "Post deleted" });
      await loadCircleDetail(detail.circle.id);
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
            <Badge variant="romantic">Text-Only Campus Communities</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              Campus Circles
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Interest-based discussion circles for Music, Coding, Fitness, Books, and campus life — zero gamification or points.
            </p>
          </div>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Circle
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circles by topic or description..."
              startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 vybe-scroll">
          {(["All", ...CIRCLE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                category === cat
                  ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {loadingList ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-64 rounded-3xl lg:col-span-4" />
          <Skeleton className="h-64 rounded-3xl lg:col-span-8" />
        </div>
      ) : circles.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Campus Circles match yet"
          description="Be the first to launch an interest circle for your favorite topic."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Circle
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Directory Column */}
          <div className="space-y-2.5 lg:col-span-4">
            {circles.map((c) => {
              const selected = selectedCircleId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCircleId(c.id)}
                  className={cn(
                    "block w-full cursor-pointer rounded-3xl border p-4 text-left transition-all",
                    selected
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/65 shadow-[var(--shadow-sm)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-romantic)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="violet">{c.category}</Badge>
                    {c.visibility === "private" ? (
                      <Lock
                        className="h-3.5 w-3.5 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <h2 className="mt-2 font-display text-base font-semibold text-[var(--text-primary)]">
                    {c.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {c.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      {c.membersCount} member{c.membersCount === 1 ? "" : "s"} •{" "}
                      {c.postsCount} posts
                    </span>
                    {c.myStatus === "active" ? (
                      <Badge variant="success">Joined</Badge>
                    ) : c.myStatus === "pending" ? (
                      <Badge variant="coral">Pending</Badge>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Circle Room */}
          <div className="lg:col-span-8">
            {loadingDetail || !detail ? (
              <Card className="p-6">
                <Skeleton className="h-32 w-full rounded-2xl" />
              </Card>
            ) : (
              <div className="space-y-4">
                <Card className="overflow-hidden p-0">
                  <div
                    className={cn(
                      "bg-gradient-to-br p-5 text-white",
                      getStoryBgGradientClass(detail.circle.themeStyle),
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="romantic">
                            {detail.circle.category}
                          </Badge>
                          <Badge variant="default">
                            {detail.circle.visibility === "private"
                              ? "Private Approval"
                              : "Public Circle"}
                          </Badge>
                        </div>
                        <h2 className="mt-2 font-display text-2xl font-bold">
                          {detail.circle.name}
                        </h2>
                        <p className="mt-1 max-w-xl text-xs text-white/85 sm:text-sm">
                          {detail.circle.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {detail.circle.myStatus === "active" ? (
                          detail.circle.createdBy !== session?.userId ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                void handleJoinOrLeave(
                                  detail.circle.id,
                                  "leave",
                                )
                              }
                            >
                              Leave
                            </Button>
                          ) : (
                            <Badge variant="success">Creator</Badge>
                          )
                        ) : detail.circle.myStatus === "pending" ? (
                          <Button variant="secondary" size="sm" disabled>
                            Request Pending
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              void handleJoinOrLeave(detail.circle.id, "join")
                            }
                          >
                            {detail.circle.visibility === "private"
                              ? "Request to Join"
                              : "Join Circle"}
                          </Button>
                        )}
                        <IconButton
                          label="Report circle"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setReportTarget({
                              type: "circle",
                              id: detail.circle.id,
                            })
                          }
                          className="text-white/80 hover:bg-white/15"
                        >
                          <Flag className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </div>
                  </div>

                  {detail.restricted ? (
                    <div className="p-8 text-center">
                      <Lock className="mx-auto h-7 w-7 text-[var(--accent-rose)]" />
                      <p className="mt-2 font-display text-base font-semibold text-[var(--text-primary)]">
                        This is a private circle
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Request membership approval to view discussions, polls, and members.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 sm:p-5">
                      <Tabs defaultValue="discussions">
                        <TabsList>
                          <TabsTrigger value="discussions">
                            Discussions ({detail.posts.length})
                          </TabsTrigger>
                          <TabsTrigger value="members">
                            Members ({detail.members.length})
                          </TabsTrigger>
                          <TabsTrigger value="rules">Rules</TabsTrigger>
                          {detail.circle.isModerator ? (
                            <TabsTrigger value="moderation">
                              Moderation ({detail.pendingMembers.length})
                            </TabsTrigger>
                          ) : null}
                        </TabsList>

                        <TabsContent value="discussions" className="space-y-4 pt-3">
                          {detail.circle.myStatus === "active" ? (
                            <form
                              onSubmit={handleCreateCirclePost}
                              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                            >
                              <Textarea
                                value={postText}
                                onChange={(e) => setPostText(e.target.value)}
                                placeholder={`Start a text discussion in ${detail.circle.name}...`}
                                maxLength={1200}
                                rows={3}
                              />
                              {includePoll ? (
                                <div className="space-y-2 rounded-xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] p-3">
                                  <Input
                                    value={pollQuestion}
                                    onChange={(e) =>
                                      setPollQuestion(e.target.value)
                                    }
                                    placeholder="Poll question..."
                                  />
                                  {pollOptionsText.map((opt, idx) => (
                                    <Input
                                      key={idx}
                                      value={opt}
                                      onChange={(e) => {
                                        const next = [...pollOptionsText];
                                        next[idx] = e.target.value;
                                        setPollOptionsText(next);
                                      }}
                                      placeholder={`Option ${idx + 1}`}
                                    />
                                  ))}
                                  {pollOptionsText.length < 4 ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPollOptionsText((p) => [...p, ""])
                                      }
                                      className="cursor-pointer text-xs font-semibold text-[var(--accent-rose)] hover:underline"
                                    >
                                      + Add option
                                    </button>
                                  ) : null}
                                </div>
                              ) : null}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => setIncludePoll((p) => !p)}
                                >
                                  <Vote className="h-3.5 w-3.5" aria-hidden="true" />
                                  {includePoll ? "Remove Poll" : "Attach Poll"}
                                </Button>
                                <Button
                                  type="submit"
                                  variant="primary"
                                  size="sm"
                                  isLoading={posting}
                                  disabled={postText.trim().length < 2}
                                >
                                  Post to Circle
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                              Join this circle to publish posts, polls, reactions, or comments.
                            </div>
                          )}

                          {detail.posts.length === 0 ? (
                            <EmptyState
                              icon={Sparkles}
                              title="No circle discussions yet"
                              description="Kick off the conversation with a question or poll."
                            />
                          ) : (
                            <div className="space-y-3">
                              {detail.posts.map((post) => {
                                const canDelete =
                                  post.userId === session?.userId ||
                                  Boolean(detail.circle.isModerator);
                                const totalVotes = post.poll
                                  ? post.poll.options.reduce(
                                      (s, o) => s + o.voteCount,
                                      0,
                                    )
                                  : 0;

                                return (
                                  <Card
                                    key={post.id}
                                    className="space-y-3 bg-[var(--bg-surface)]/80 p-4"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <Link
                                        href={`${SITE_CONFIG.routes.profile}/${post.author.username}`}
                                        className="flex items-center gap-2.5"
                                      >
                                        <Avatar
                                          src={
                                            post.author.avatarPath ?? undefined
                                          }
                                          alt={post.author.displayName}
                                          initials={getInitials(
                                            post.author.displayName,
                                          )}
                                          size="sm"
                                        />
                                        <div>
                                          <p className="text-xs font-semibold text-[var(--text-primary)] hover:underline">
                                            {post.author.displayName}
                                          </p>
                                          <p className="text-[11px] text-[var(--text-muted)]">
                                            @{post.author.username} •{" "}
                                            {formatRelativeLabel(post.createdAt)}
                                          </p>
                                        </div>
                                      </Link>
                                      <div className="flex items-center gap-1">
                                        {canDelete ? (
                                          <IconButton
                                            label="Delete post"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                              void handleDeletePost(post.id)
                                            }
                                          >
                                            <Trash2 className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                                          </IconButton>
                                        ) : null}
                                        <IconButton
                                          label="Report post"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            setReportTarget({
                                              type: "circle_post",
                                              id: post.id,
                                            })
                                          }
                                        >
                                          <Flag className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                                        </IconButton>
                                      </div>
                                    </div>

                                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                                      {post.content}
                                    </p>

                                    {post.poll ? (
                                      <div className="space-y-2 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] p-3">
                                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                                          {post.poll.question}
                                        </p>
                                        {post.poll.options.map((opt) => {
                                          const pct =
                                            totalVotes > 0
                                              ? Math.round(
                                                  (opt.voteCount / totalVotes) *
                                                    100,
                                                )
                                              : 0;
                                          return (
                                            <button
                                              key={opt.id}
                                              type="button"
                                              onClick={() =>
                                                void handleVotePoll(
                                                  post.poll!.id,
                                                  opt.id,
                                                )
                                              }
                                              className={cn(
                                                "relative w-full cursor-pointer overflow-hidden rounded-xl border px-3 py-2 text-left text-xs",
                                                opt.viewerVoted
                                                  ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] font-semibold"
                                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]",
                                              )}
                                            >
                                              <span
                                                aria-hidden="true"
                                                className="absolute inset-y-0 left-0 bg-[var(--accent-rose)]/15"
                                                style={{ width: `${pct}%` }}
                                              />
                                              <span className="relative flex justify-between">
                                                <span>{opt.label}</span>
                                                <span className="text-[11px] text-[var(--accent-rose)]">
                                                  {pct}% ({opt.voteCount})
                                                </span>
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    ) : null}

                                    <div className="flex items-center gap-4 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleToggleReaction(post.id)
                                        }
                                        className={cn(
                                          "inline-flex cursor-pointer items-center gap-1.5 font-medium",
                                          post.viewerReaction
                                            ? "text-[var(--accent-rose)]"
                                            : "hover:text-[var(--text-primary)]",
                                        )}
                                      >
                                        <Heart
                                          className={cn(
                                            "h-3.5 w-3.5",
                                            post.viewerReaction &&
                                              "fill-current",
                                          )}
                                        />
                                        {post.reactionsCount}
                                      </button>
                                      <span className="inline-flex items-center gap-1.5">
                                        <MessageSquare className="h-3.5 w-3.5" />
                                        {post.comments.length} comments
                                      </span>
                                    </div>

                                    {/* Comments */}
                                    {post.comments.length > 0 ? (
                                      <div className="space-y-1.5 rounded-2xl bg-[var(--bg-elevated)]/70 p-3">
                                        {post.comments.map((cm) => (
                                          <div
                                            key={cm.id}
                                            className="text-xs text-[var(--text-secondary)]"
                                          >
                                            <Link
                                              href={`${SITE_CONFIG.routes.profile}/${cm.authorUsername}`}
                                              className="font-semibold text-[var(--text-primary)] hover:underline"
                                            >
                                              {cm.authorDisplayName}
                                            </Link>{" "}
                                            <span>{cm.content}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : null}

                                    {detail.circle.myStatus === "active" ? (
                                      <div className="flex items-center gap-2">
                                        <Input
                                          value={commentInputs[post.id] ?? ""}
                                          onChange={(e) =>
                                            setCommentInputs((prev) => ({
                                              ...prev,
                                              [post.id]: e.target.value,
                                            }))
                                          }
                                          placeholder="Write a reply..."
                                          className="h-8 text-xs"
                                        />
                                        <IconButton
                                          label="Send comment"
                                          variant="romantic"
                                          size="sm"
                                          onClick={() =>
                                            void handleAddComment(post.id)
                                          }
                                        >
                                          <Send className="h-3.5 w-3.5" />
                                        </IconButton>
                                      </div>
                                    ) : null}
                                  </Card>
                                );
                              })}
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="members" className="space-y-2 pt-3">
                          {detail.members.map((m) => (
                            <div
                              key={m.userId}
                              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                            >
                              <Link
                                href={`${SITE_CONFIG.routes.profile}/${m.username}`}
                                className="flex items-center gap-2.5"
                              >
                                <Avatar
                                  src={m.avatarPath ?? undefined}
                                  alt={m.displayName}
                                  initials={getInitials(m.displayName)}
                                  size="sm"
                                />
                                <div>
                                  <p className="text-xs font-semibold text-[var(--text-primary)] hover:underline">
                                    {m.displayName}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-muted)]">
                                    @{m.username}
                                  </p>
                                </div>
                              </Link>
                              <Badge
                                variant={
                                  m.role === "admin"
                                    ? "romantic"
                                    : m.role === "moderator"
                                      ? "violet"
                                      : "default"
                                }
                              >
                                {m.role}
                              </Badge>
                            </div>
                          ))}
                        </TabsContent>

                        <TabsContent value="rules" className="pt-3">
                          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                            <p className="font-semibold text-[var(--text-primary)]">
                              Circle Guidelines
                            </p>
                            <p className="mt-1.5 whitespace-pre-wrap">
                              {detail.circle.rules ||
                                "Keep discussions welcoming, respectful, text-first, and free from harassment or spam."}
                            </p>
                          </div>
                        </TabsContent>

                        {detail.circle.isModerator ? (
                          <TabsContent
                            value="moderation"
                            className="space-y-3 pt-3"
                          >
                            <div>
                              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                                <Shield className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                                Pending Join Requests (
                                {detail.pendingMembers.length})
                              </p>
                              {detail.pendingMembers.length === 0 ? (
                                <p className="text-xs text-[var(--text-muted)]">
                                  No pending join requests.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {detail.pendingMembers.map((pm) => (
                                    <div
                                      key={pm.userId}
                                      className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                                    >
                                      <span className="text-xs font-semibold">
                                        {pm.displayName} (@{pm.username})
                                      </span>
                                      <div className="flex gap-1.5">
                                        <Button
                                          variant="primary"
                                          size="sm"
                                          onClick={() =>
                                            void handleModMember(
                                              pm.userId,
                                              "approve",
                                            )
                                          }
                                        >
                                          <Check className="h-3.5 w-3.5" />
                                          Approve
                                        </Button>
                                        <Button
                                          variant="secondary"
                                          size="sm"
                                          onClick={() =>
                                            void handleModMember(
                                              pm.userId,
                                              "remove",
                                            )
                                          }
                                        >
                                          Decline
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div>
                              <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                                Manage Active Members
                              </p>
                              <div className="space-y-2">
                                {detail.members
                                  .filter(
                                    (m) =>
                                      m.userId !== detail.circle.createdBy &&
                                      m.userId !== session?.userId,
                                  )
                                  .map((m) => (
                                    <div
                                      key={m.userId}
                                      className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                                    >
                                      <span className="text-xs font-medium">
                                        {m.displayName} ({m.role})
                                      </span>
                                      <div className="flex gap-1.5">
                                        <Button
                                          variant="secondary"
                                          size="sm"
                                          onClick={() =>
                                            void handleModMember(
                                              m.userId,
                                              m.role === "moderator"
                                                ? "demote_member"
                                                : "promote_mod",
                                            )
                                          }
                                        >
                                          <UserCheck className="h-3.5 w-3.5" />
                                          {m.role === "moderator"
                                            ? "Demote"
                                            : "Make Mod"}
                                        </Button>
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          onClick={() =>
                                            void handleModMember(
                                              m.userId,
                                              "remove",
                                            )
                                          }
                                        >
                                          <UserMinus className="h-3.5 w-3.5" />
                                          Remove
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          </TabsContent>
                        ) : null}
                      </Tabs>
                    </div>
                  )}
                </Card>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Circle Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg vybe-scroll">
          <DialogHeader>
            <DialogTitle>Create Campus Circle</DialogTitle>
            <DialogDescription>
              Start a text-only community around a shared campus interest.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCircle} className="mt-2 space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Circle Name</Label>
              <Input
                id="c-name"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="e.g., Late Night Indie & Vinyl"
                maxLength={64}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-cat">Category</Label>
              <select
                id="c-cat"
                value={cCategory}
                onChange={(e) =>
                  setCCategory(e.target.value as CircleCategory)
                }
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {CIRCLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-desc">Description</Label>
              <Textarea
                id="c-desc"
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="What will members talk about here?"
                maxLength={420}
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-rules">Circle Rules (optional)</Label>
              <Textarea
                id="c-rules"
                value={cRules}
                onChange={(e) => setCRules(e.target.value)}
                placeholder="Respectful feedback, no spam..."
                maxLength={1000}
                rows={2}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Privacy</Label>
                <div className="flex gap-2">
                  {(["public", "private"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCVisibility(v)}
                      className={cn(
                        "flex-1 cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold capitalize",
                        cVisibility === v
                          ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                      )}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Banner Gradient</Label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {STORY_BG_STYLES.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      title={bg.label}
                      onClick={() => setCTheme(bg.id)}
                      className={cn(
                        "h-7 w-7 cursor-pointer rounded-full border-2 bg-gradient-to-br",
                        bg.gradientClass,
                        cTheme === bg.id
                          ? "scale-110 border-white"
                          : "border-transparent",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={creatingCircle}
              >
                Create Circle
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {reportTarget ? (
        <ReportDialog
          open={Boolean(reportTarget)}
          onOpenChange={(open) => {
            if (!open) setReportTarget(null);
          }}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
        />
      ) : null}
    </div>
  );
}

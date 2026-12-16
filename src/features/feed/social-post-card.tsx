"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Bookmark,
  Flag,
  Flame,
  Heart,
  Laugh,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { formatCompactCount } from "@/lib/utilities/formatters";
import { useAuth } from "@/providers/auth-provider";
import { socialFeedService } from "@/services/feed/feed.service";
import type { ReactionKind, SocialPostView } from "@/types";
import { PollWidget } from "./poll-widget";
import { PostCommentsPanel } from "./post-comments-panel";

const REACTION_OPTIONS: Array<{
  type: ReactionKind;
  label: string;
  icon: typeof Heart;
}> = [
  { type: "like", label: "Like", icon: Heart },
  { type: "love", label: "Love", icon: Flame },
  { type: "spark", label: "Spark", icon: Sparkles },
  { type: "laugh", label: "Laugh", icon: Laugh },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

interface SocialPostCardProps {
  post: SocialPostView;
  onPostUpdated: (updated: SocialPostView) => void;
  onPostDeleted: (postId: string) => void;
}

export function SocialPostCard({
  post,
  onPostUpdated,
  onPostDeleted,
}: SocialPostCardProps) {
  const { session } = useAuth();
  const { toast } = useToast();

  const [commentsOpen, setCommentsOpen] = React.useState(false);
  const [commentsCount, setCommentsCount] = React.useState(post.commentsCount);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editContent, setEditContent] = React.useState(post.content);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);

  const isOwner = session?.userId === post.author.id;

  const handleReact = async (reactionType: ReactionKind) => {
    if (!session) return;
    const prev = post;

    const removing = prev.viewerReaction === reactionType;
    const nextReaction = removing ? null : reactionType;
    const nextTotal =
      prev.totalReactions +
      (removing ? -1 : prev.viewerReaction ? 0 : 1);

    onPostUpdated({
      ...prev,
      viewerReaction: nextReaction,
      totalReactions: Math.max(0, nextTotal),
    });

    try {
      await socialFeedService.toggleReaction(
        prev.id,
        session.userId,
        reactionType,
        prev.viewerReaction,
      );
    } catch (err) {
      onPostUpdated(prev);
      toast({
        title: "Could not update reaction",
        description: err instanceof Error ? err.message : "Try again.",
      });
    }
  };

  const handleBookmark = async () => {
    if (!session) return;
    const prev = post;
    const nextBookmarked = !prev.viewerBookmarked;
    onPostUpdated({ ...prev, viewerBookmarked: nextBookmarked });

    try {
      await socialFeedService.toggleBookmark(
        prev.id,
        session.userId,
        prev.viewerBookmarked,
      );
      toast({
        title: nextBookmarked ? "Saved to bookmarks" : "Removed from bookmarks",
      });
    } catch (err) {
      onPostUpdated(prev);
      toast({
        title: "Could not update bookmark",
        description: err instanceof Error ? err.message : "Try again.",
      });
    }
  };

  const handleSaveEdit = async () => {
    if (!session || !editContent.trim()) return;
    setSavingEdit(true);
    try {
      await socialFeedService.updateOwnPost(post.id, session.userId, {
        content: editContent,
      });
      onPostUpdated({ ...post, content: editContent.trim() });
      setEditOpen(false);
      toast({ title: "Post updated", tone: "success" });
    } catch (err) {
      toast({
        title: "Could not update post",
        description: err instanceof Error ? err.message : "Try again.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!session) return;
    try {
      await socialFeedService.deleteOwnPost(post.id, session.userId);
      onPostDeleted(post.id);
      toast({ title: "Post deleted" });
    } catch (err) {
      toast({
        title: "Could not delete post",
        description: err instanceof Error ? err.message : "Try again.",
      });
    }
  };

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/profile/${post.author.username}`
        : "";
    try {
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
      }
      toast({ title: "Link copied to clipboard" });
    } catch {
      toast({ title: "Share ready" });
    }
  };

  return (
    <Card className="overflow-hidden p-5 transition-colors hover:border-[var(--border-default)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            src={post.author.avatarUrl}
            alt={post.author.displayName}
            initials={post.author.initials}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/profile/${post.author.username}`}
                className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-rose)]"
              >
                {post.author.displayName}
              </Link>
              <span className="text-xs text-[var(--text-muted)]">
                @{post.author.username} • {formatRelativeTime(post.createdAt)}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              {post.author.collegeName ? (
                <span>
                  {post.author.collegeName}
                  {post.author.department ? ` • ${post.author.department}` : ""}
                </span>
              ) : null}
              {post.locationTag ? (
                <span className="inline-flex items-center gap-1 text-[var(--accent-coral)]">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {post.locationTag}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Badge variant="violet">{post.mood}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Post options"
                className="cursor-pointer rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isOwner ? (
                <>
                  <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit Post
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void handleDelete()}>
                    <Trash2
                      className="h-4 w-4 text-[var(--status-danger)]"
                      aria-hidden="true"
                    />
                    Delete Post
                  </DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                  <Flag className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
                  Report Post
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Caption */}
      <p className="mt-3.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
        {post.content}
      </p>

      {/* Poll Attachment */}
      {post.poll ? <PollWidget poll={post.poll} /> : null}

      {/* Hashtags */}
      {post.hashtags.length > 0 ? (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {post.hashtags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-rose)]"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex flex-wrap items-center gap-1">
          {REACTION_OPTIONS.map((rx) => {
            const Icon = rx.icon;
            const active = post.viewerReaction === rx.type;
            return (
              <motion.button
                key={rx.type}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => void handleReact(rx.type)}
                aria-pressed={active}
                title={rx.label}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
                )}
              >
                <Icon
                  className={cn("h-3.5 w-3.5", active && "fill-current")}
                  aria-hidden="true"
                />
                {rx.type === "like" ? (
                  <span>{formatCompactCount(post.totalReactions)}</span>
                ) : null}
              </motion.button>
            );
          })}

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{formatCompactCount(commentsCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share post"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          aria-pressed={post.viewerBookmarked}
          aria-label={post.viewerBookmarked ? "Remove bookmark" : "Bookmark post"}
          onClick={() => void handleBookmark()}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors",
            post.viewerBookmarked
              ? "bg-[var(--accent-violet)]/15 text-[var(--accent-violet)]"
              : "text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
          )}
        >
          <Bookmark
            className={cn("h-4 w-4", post.viewerBookmarked && "fill-current")}
            aria-hidden="true"
          />
        </button>
      </div>

      {commentsOpen ? (
        <PostCommentsPanel
          postId={post.id}
          onCountChange={(delta) =>
            setCommentsCount((prev) => Math.max(0, prev + delta))
          }
        />
      ) : null}

      {/* Edit Post Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit your post</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            maxLength={1000}
            className="mt-2 min-h-[120px]"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={savingEdit}
              disabled={!editContent.trim()}
              onClick={() => void handleSaveEdit()}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="post"
        targetId={post.id}
        targetLabel="post"
      />
    </Card>
  );
}

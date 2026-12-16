"use client";

import * as React from "react";
import Link from "next/link";
import { CornerDownRight, Flag, Pencil, Send, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { socialFeedService } from "@/services/feed/feed.service";
import type { SocialPostComment } from "@/types";

interface PostCommentsPanelProps {
  postId: string;
  onCountChange?: (delta: number) => void;
}

export function PostCommentsPanel({
  postId,
  onCountChange,
}: PostCommentsPanelProps) {
  const { session } = useAuth();
  const { toast } = useToast();

  const [comments, setComments] = React.useState<SocialPostComment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<SocialPostComment | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(
    null,
  );

  React.useEffect(() => {
    let active = true;
    socialFeedService
      .getComments(postId)
      .then((rows) => {
        if (active) setComments(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !draft.trim()) return;
    setSubmitting(true);
    try {
      const created = await socialFeedService.createComment({
        postId,
        userId: session.userId,
        content: draft,
        parentCommentId: replyTo?.id ?? null,
      });
      setComments((prev) => [...prev, created]);
      setDraft("");
      setReplyTo(null);
      onCountChange?.(1);
    } catch (err) {
      toast({
        title: "Could not add comment",
        description: err instanceof Error ? err.message : "Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!session || !editDraft.trim()) return;
    try {
      await socialFeedService.updateOwnComment(
        commentId,
        session.userId,
        editDraft,
      );
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, content: editDraft.trim() } : c,
        ),
      );
      setEditingId(null);
    } catch (err) {
      toast({
        title: "Could not update comment",
        description: err instanceof Error ? err.message : "Try again.",
      });
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!session) return;
    try {
      await socialFeedService.deleteOwnComment(commentId, session.userId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onCountChange?.(-1);
    } catch (err) {
      toast({
        title: "Could not delete comment",
        description: err instanceof Error ? err.message : "Try again.",
      });
    }
  };

  const topLevel = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, SocialPostComment[]>();
  for (const c of comments) {
    if (c.parentCommentId) {
      const list = repliesByParent.get(c.parentCommentId) ?? [];
      list.push(c);
      repliesByParent.set(c.parentCommentId, list);
    }
  }

  const renderComment = (comment: SocialPostComment, isReply = false) => {
    const isOwner = session?.userId === comment.author.id;
    const isEditing = editingId === comment.id;

    return (
      <div
        key={comment.id}
        className={
          isReply
            ? "ml-8 mt-2 border-l border-[var(--border-default)] pl-3"
            : "mt-3"
        }
      >
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-3">
          <Avatar
            src={comment.author.avatarUrl}
            alt={comment.author.displayName}
            initials={comment.author.initials}
            size="xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/profile/${comment.author.username}`}
                className="text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-rose)]"
              >
                {comment.author.displayName}{" "}
                <span className="font-normal text-[var(--text-muted)]">
                  @{comment.author.username}
                </span>
              </Link>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                {!isReply ? (
                  <button
                    type="button"
                    onClick={() => setReplyTo(comment)}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--accent-rose)]"
                  >
                    <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                    Reply
                  </button>
                ) : null}
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      aria-label="Edit comment"
                      onClick={() => {
                        setEditingId(comment.id);
                        setEditDraft(comment.content);
                      }}
                      className="cursor-pointer p-0.5 hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete comment"
                      onClick={() => void handleDelete(comment.id)}
                      className="cursor-pointer p-0.5 hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label="Report comment"
                    onClick={() => setReportTargetId(comment.id)}
                    className="cursor-pointer p-0.5 hover:text-[var(--accent-rose)]"
                  >
                    <Flag className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {isEditing ? (
              <div className="mt-2 flex gap-2">
                <Input
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSaveEdit(comment.id)}
                >
                  Save
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {comment.content}
              </p>
            )}
          </div>
        </div>

        {(repliesByParent.get(comment.id) ?? []).map((reply) =>
          renderComment(reply, true),
        )}
      </div>
    );
  };

  return (
    <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
      {loading ? (
        <Skeleton className="h-14 w-full rounded-2xl" />
      ) : (
        <div>
          {topLevel.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No comments yet — start the conversation.
            </p>
          ) : (
            topLevel.map((comment) => renderComment(comment, false))
          )}
        </div>
      )}

      <form onSubmit={handleCreate} className="mt-3 space-y-2">
        {replyTo ? (
          <div className="flex items-center justify-between rounded-xl bg-[var(--bg-burgundy-tint)]/60 px-3 py-1.5 text-[11px] text-[var(--text-primary)]">
            <span>Replying to @{replyTo.author.username}</span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="cursor-pointer font-semibold text-[var(--accent-rose)]"
            >
              Cancel
            </button>
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              replyTo
                ? `Reply to @${replyTo.author.username}...`
                : "Write a comment..."
            }
            aria-label="Write a post comment"
            className="h-9 text-xs"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!draft.trim() || submitting}
            isLoading={submitting}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </form>

      {reportTargetId ? (
        <ReportDialog
          open={Boolean(reportTargetId)}
          onOpenChange={(open) => {
            if (!open) setReportTargetId(null);
          }}
          targetType="comment"
          targetId={reportTargetId}
          targetLabel="comment"
        />
      ) : null}
    </div>
  );
}

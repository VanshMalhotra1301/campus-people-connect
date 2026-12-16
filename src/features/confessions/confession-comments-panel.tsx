"use client";

import * as React from "react";
import { CornerDownRight, Flag, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { confessionService } from "@/services/confessions/confession.service";
import type { AnonymousConfessionComment } from "@/types";

export function ConfessionCommentsPanel({
  confessionId,
  onCountChange,
}: {
  confessionId: string;
  onCountChange?: (delta: number) => void;
}) {
  const { toast } = useToast();
  const [comments, setComments] = React.useState<AnonymousConfessionComment[]>(
    [],
  );
  const [loading, setLoading] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [replyTo, setReplyTo] =
    React.useState<AnonymousConfessionComment | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(
    null,
  );

  React.useEffect(() => {
    let active = true;
    confessionService
      .getComments(confessionId)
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
  }, [confessionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSubmitting(true);
    try {
      const created = await confessionService.createComment({
        confessionId,
        content: draft,
        parentCommentId: replyTo?.id ?? null,
      });
      setComments((prev) => [...prev, created]);
      setDraft("");
      setReplyTo(null);
      onCountChange?.(1);
    } catch (err) {
      toast({
        title: "Could not add reply",
        description: err instanceof Error ? err.message : "Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const topLevel = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, AnonymousConfessionComment[]>();
  for (const c of comments) {
    if (c.parentCommentId) {
      const arr = repliesByParent.get(c.parentCommentId) ?? [];
      arr.push(c);
      repliesByParent.set(c.parentCommentId, arr);
    }
  }

  const renderItem = (item: AnonymousConfessionComment, isReply = false) => (
    <div
      key={item.id}
      className={
        isReply
          ? "ml-6 mt-2 border-l border-[var(--border-romantic)]/50 pl-3"
          : "mt-2.5"
      }
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold text-[var(--accent-rose)]">
            {item.anonymousDisplayName}
          </span>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            {!isReply ? (
              <button
                type="button"
                onClick={() => setReplyTo(item)}
                className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--accent-rose)]"
              >
                <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                Reply
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Report anonymous comment"
              onClick={() => setReportTargetId(item.id)}
              className="cursor-pointer hover:text-[var(--accent-rose)]"
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
          {item.content}
        </p>
      </div>
      {(repliesByParent.get(item.id) ?? []).map((reply) =>
        renderItem(reply, true),
      )}
    </div>
  );

  return (
    <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
      {loading ? (
        <Skeleton className="h-14 w-full rounded-2xl" />
      ) : topLevel.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          No anonymous replies yet.
        </p>
      ) : (
        topLevel.map((item) => renderItem(item, false))
      )}

      <form onSubmit={handleSubmit} className="mt-3 space-y-2">
        {replyTo ? (
          <div className="flex items-center justify-between rounded-xl bg-[var(--bg-burgundy-tint)] px-3 py-1.5 text-[11px]">
            <span>Replying to {replyTo.anonymousDisplayName}</span>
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
                ? `Reply anonymously to ${replyTo.anonymousDisplayName}...`
                : "Comment anonymously..."
            }
            aria-label="Write an anonymous comment"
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
          targetType="confession_comment"
          targetId={reportTargetId}
          targetLabel="anonymous reply"
        />
      ) : null}
    </div>
  );
}

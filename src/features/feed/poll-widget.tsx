"use client";

import * as React from "react";
import { BarChart3, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { socialFeedService } from "@/services/feed/feed.service";
import type { PollOptionView, PollView } from "@/types";

export function PollWidget({ poll }: { poll: PollView }) {
  const { toast } = useToast();
  const [override, setOverride] = React.useState<{
    pollId: string;
    options: PollOptionView[];
  } | null>(null);
  const [votingId, setVotingId] = React.useState<string | null>(null);

  const options =
    override && override.pollId === poll.id ? override.options : poll.options;

  const totalVotes = options.reduce((acc, o) => acc + o.voteCount, 0);
  const hasVoted = options.some((o) => o.viewerVoted);

  const handleVote = async (optionId: string) => {
    const previous = options;
    setVotingId(optionId);

    const optimistic = previous.map((o) => {
      if (o.id === optionId) {
        return {
          ...o,
          voteCount: o.viewerVoted ? o.voteCount : o.voteCount + 1,
          viewerVoted: true,
        };
      }
      return o.viewerVoted
        ? { ...o, voteCount: Math.max(0, o.voteCount - 1), viewerVoted: false }
        : o;
    });
    setOverride({ pollId: poll.id, options: optimistic });

    try {
      const updated = await socialFeedService.castPollVote(poll.id, optionId);
      setOverride({ pollId: poll.id, options: updated });
    } catch (err) {
      setOverride({ pollId: poll.id, options: previous });
      toast({
        title: "Could not record vote",
        description:
          err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="mt-3.5 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-surface)]/75 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-rose)]">
        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Poll</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
        {poll.question}
      </p>

      <div className="mt-3 space-y-2">
        {options.map((opt) => {
          const pct =
            totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={votingId !== null}
              onClick={() => void handleVote(opt.id)}
              className={cn(
                "relative w-full cursor-pointer overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                opt.viewerVoted
                  ? "border-[var(--border-romantic)] bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              {hasVoted ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[var(--accent-rose)]/18 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              ) : null}
              <span className="relative flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate">
                  {opt.viewerVoted ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent-rose)]"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="truncate">{opt.label}</span>
                </span>
                {hasVoted ? (
                  <span className="shrink-0 font-mono text-[11px] text-[var(--accent-rose)]">
                    {pct}%
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-[var(--text-muted)]">
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
      </p>
    </div>
  );
}

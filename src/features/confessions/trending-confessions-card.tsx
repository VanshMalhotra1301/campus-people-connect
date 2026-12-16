"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Flame, Heart, MessageSquare, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utilities/cn";
import type { Confession } from "@/types";

interface TrendingConfessionsCardProps {
  confessions: Confession[];
}

export function TrendingConfessionsCard({
  confessions,
}: TrendingConfessionsCardProps) {
  const [likedIds, setLikedIds] = React.useState<string[]>([]);

  const toggleHeart = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <Card variant="romance" className="p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Trending Campus Confessions
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Anonymous notes across Northbridge quads
            </p>
          </div>
        </div>
        <Link
          href={SITE_CONFIG.routes.confessions}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-rose)] hover:underline"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {confessions.slice(0, 2).map((confession) => {
          const liked = likedIds.includes(confession.id);
          return (
            <div
              key={confession.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[var(--accent-rose)]">
                    {confession.code}
                  </span>
                  <Badge variant="default">{confession.category}</Badge>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  &ldquo;{confession.body}&rdquo;
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                <span className="truncate">{confession.campusZone}</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleHeart(confession.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 font-semibold transition-colors",
                      liked
                        ? "text-[var(--accent-rose)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--accent-rose)]",
                    )}
                  >
                    <Heart
                      className={cn("h-3.5 w-3.5", liked && "fill-current")}
                      aria-hidden="true"
                    />
                    <span>{confession.heartsCount + (liked ? 1 : 0)}</span>
                  </button>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {confession.repliesCount}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-[var(--accent-rose)]" aria-hidden="true" />
          Protected campus anonymity • Moderated feed preview
        </span>
      </div>
    </Card>
  );
}

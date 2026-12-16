"use client";

import * as React from "react";
import {
  Bookmark,
  Flag,
  Flame,
  Heart,
  Laugh,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PostCardSkeleton } from "@/components/ui/skeleton";
import { PollWidget } from "@/features/feed/poll-widget";
import { ReportDialog } from "@/features/moderation/report-modal";
import { useToast } from "@/hooks/use-toast";
import { getActiveBackendMode } from "@/lib/config/env";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import { confessionService } from "@/services/confessions/confession.service";
import type {
  AnonymousConfessionView,
  Confession,
  ConfessionBoardCategory,
  ReactionKind,
} from "@/types";
import { ConfessionCommentsPanel } from "./confession-comments-panel";
import { CreateConfessionModal } from "./create-confession-modal";

const BOARD_CATEGORIES: ConfessionBoardCategory[] = [
  "All Confessions",
  "Crush Confessions",
  "Campus Tea",
  "Late Night Thoughts",
  "Unpopular Opinions",
  "Friendship Problems",
  "Relationship Stories",
  "Anonymous Advice",
];

const REACTION_BUTTONS: Array<{
  type: ReactionKind;
  label: string;
  icon: typeof Heart;
}> = [
  { type: "like", label: "Heart", icon: Heart },
  { type: "love", label: "Relate", icon: Flame },
  { type: "spark", label: "Spark", icon: Sparkles },
  { type: "laugh", label: "Laugh", icon: Laugh },
];

export function ConfessionsView({
  fallbackConfessions = [],
}: {
  fallbackConfessions?: Confession[];
}) {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [category, setCategory] =
    React.useState<ConfessionBoardCategory>("All Confessions");
  const [sort, setSort] = React.useState<"latest" | "trending">("latest");
  const [items, setItems] = React.useState<AnonymousConfessionView[]>(() =>
    fallbackConfessions.map((c) => ({
      id: c.id,
      category: "Crush Confessions",
      content: c.body,
      mediaPath: null,
      signedMediaUrl: null,
      anonymousDisplayName: `Anonymous Rose ${c.code}`,
      campusZone: c.campusZone,
      createdAt: "2026-10-10T12:00:00.000Z",
      reactionsCount: c.heartsCount,
      commentsCount: c.repliesCount,
      viewerReaction: null,
      viewerBookmarked: false,
      poll: null,
    })),
  );
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [openCommentsId, setOpenCommentsId] = React.useState<string | null>(
    null,
  );
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(
    null,
  );

  const activeFeedKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${category}:${sort}`
      : "demo";
  const loading =
    backendMode === "supabase" && Boolean(session) && loadedKey !== activeFeedKey;

  React.useEffect(() => {
    if (backendMode !== "supabase" || !session) {
      return;
    }

    let cancelled = false;
    confessionService
      .getFeed({
        category,
        sort,
        limit: 12,
      })
      .then((page) => {
        if (cancelled) return;
        setItems(page.items);
        setCursor(page.nextCursor);
        setHasMore(page.hasMore);
        setLoadedKey(activeFeedKey);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setHasMore(false);
        setLoadedKey(activeFeedKey);
      });

    return () => {
      cancelled = true;
    };
  }, [backendMode, session, category, sort, activeFeedKey]);

  const loadOlder = async () => {
    if (!hasMore || !cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await confessionService.getFeed({
        category,
        sort,
        limit: 12,
        cursorCreatedAt: cursor,
      });
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev];
        for (const item of page.items) {
          if (!seen.has(item.id)) next.push(item);
        }
        return next;
      });
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      toast({
        title: "Could not load older confessions",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const handleReact = async (
    confession: AnonymousConfessionView,
    reactionType: ReactionKind,
  ) => {
    if (getActiveBackendMode() !== "supabase" || !session) return;

    const removing = confession.viewerReaction === reactionType;
    const nextReaction = removing ? null : reactionType;
    const nextCount = Math.max(
      0,
      confession.reactionsCount +
        (removing ? -1 : confession.viewerReaction ? 0 : 1),
    );

    setItems((prev) =>
      prev.map((item) =>
        item.id === confession.id
          ? {
              ...item,
              viewerReaction: nextReaction,
              reactionsCount: nextCount,
            }
          : item,
      ),
    );

    try {
      await confessionService.toggleReaction(
        confession.id,
        session.userId,
        reactionType,
        confession.viewerReaction,
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((item) => (item.id === confession.id ? confession : item)),
      );
      toast({
        title: "Could not save reaction",
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleBookmark = async (confession: AnonymousConfessionView) => {
    if (getActiveBackendMode() !== "supabase" || !session) return;

    const nextBookmarked = !confession.viewerBookmarked;
    setItems((prev) =>
      prev.map((item) =>
        item.id === confession.id
          ? { ...item, viewerBookmarked: nextBookmarked }
          : item,
      ),
    );

    try {
      await confessionService.toggleBookmark(
        confession.id,
        session.userId,
        confession.viewerBookmarked,
      );
      toast({
        title: nextBookmarked ? "Confession saved" : "Removed from saved",
      });
    } catch (err) {
      setItems((prev) =>
        prev.map((item) => (item.id === confession.id ? confession : item)),
      );
      toast({
        title: "Could not update saved state",
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Anonymous Confessions Wall"
        title="Speak freely with pseudonyms"
        description="Every confession uses a generated pseudonym. Author identities are stored in strictly protected authorship tables that students can never query."
        action={
          <Button
            variant="primary"
            size="md"
            onClick={() => setComposerOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Confession
          </Button>
        }
      />

      {/* Sort & Category Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={sort === "latest" ? "romantic" : "secondary"}
              size="sm"
              onClick={() => setSort("latest")}
            >
              Latest
            </Button>
            <Button
              type="button"
              variant={sort === "trending" ? "romantic" : "secondary"}
              size="sm"
              onClick={() => setSort("trending")}
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Trending
            </Button>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck
              className="h-3.5 w-3.5 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            Moderated for safety &amp; doxxing prevention
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BOARD_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                category === item
                  ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Confessions List */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Flame}
          badgeLabel={category}
          title="No confessions in this category yet"
          description="Drop the first anonymous note, crush confession, or late-night thought."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setComposerOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Drop a Confession
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => {
              const commentsOpen = openCommentsId === item.id;
              return (
                <Card
                  key={item.id}
                  variant="romance"
                  className="flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent-rose)]">
                        {item.anonymousDisplayName}
                      </span>
                      <Badge variant="violet">{item.category}</Badge>
                    </div>

                    <p className="mt-3.5 whitespace-pre-wrap font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                      &ldquo;{item.content}&rdquo;
                    </p>

                    {item.poll ? <PollWidget poll={item.poll} /> : null}
                  </div>

                  <div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                      <span>
                        {item.campusZone ? `${item.campusZone} • ` : ""}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>

                      <div className="flex items-center gap-1">
                        {REACTION_BUTTONS.map((btn) => {
                          const Icon = btn.icon;
                          const active = item.viewerReaction === btn.type;
                          return (
                            <button
                              key={btn.type}
                              type="button"
                              title={btn.label}
                              onClick={() => void handleReact(item, btn.type)}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors",
                                active
                                  ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                                  : "text-[var(--text-secondary)] hover:text-[var(--accent-rose)]",
                              )}
                            >
                              <Icon
                                className={cn(
                                  "h-3.5 w-3.5",
                                  active && "fill-current",
                                )}
                                aria-hidden="true"
                              />
                              {btn.type === "like" ? (
                                <span>{item.reactionsCount}</span>
                              ) : null}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() =>
                            setOpenCommentsId(commentsOpen ? null : item.id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <MessageSquare
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>{item.commentsCount}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="Save confession"
                          onClick={() => void handleBookmark(item)}
                          className={cn(
                            "cursor-pointer rounded-lg p-1 transition-colors",
                            item.viewerBookmarked
                              ? "text-[var(--accent-violet)]"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                          )}
                        >
                          <Bookmark
                            className={cn(
                              "h-3.5 w-3.5",
                              item.viewerBookmarked && "fill-current",
                            )}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          aria-label="Report confession"
                          onClick={() => setReportTargetId(item.id)}
                          className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)]"
                        >
                          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {commentsOpen ? (
                      <ConfessionCommentsPanel
                        confessionId={item.id}
                        onCountChange={(delta) =>
                          setItems((prev) =>
                            prev.map((c) =>
                              c.id === item.id
                                ? {
                                    ...c,
                                    commentsCount: Math.max(
                                      0,
                                      c.commentsCount + delta,
                                    ),
                                  }
                                : c,
                            ),
                          )
                        }
                      />
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                size="sm"
                isLoading={loadingMore}
                onClick={() => void loadOlder()}
              >
                Load older confessions
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <CreateConfessionModal
        open={composerOpen}
        onOpenChange={setComposerOpen}
        onCreated={(created) => {
          setItems((prev) => [created, ...prev]);
        }}
      />

      {reportTargetId ? (
        <ReportDialog
          open={Boolean(reportTargetId)}
          onOpenChange={(open) => {
            if (!open) setReportTargetId(null);
          }}
          targetType="confession"
          targetId={reportTargetId}
          targetLabel="confession"
        />
      ) : null}
    </div>
  );
}

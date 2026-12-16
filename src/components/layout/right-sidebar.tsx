"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Flame, Hash, Sparkles, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utilities/formatters";
import { MOCK_TRENDING_TOPICS, SUGGESTED_PROFILES } from "@/mock-data";
import { useAuth } from "@/providers/auth-provider";
import { socialService } from "@/services/social/social.service";
import type { CampusEventRecord, FollowSuggestionItem } from "@/types";

export function RightSidebar() {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [trendingTags, setTrendingTags] = React.useState<
    Array<{ name: string; postCount: number }>
  >([]);
  const [suggestions, setSuggestions] = React.useState<FollowSuggestionItem[]>([]);
  const [upcomingEvents, setUpcomingEvents] = React.useState<CampusEventRecord[]>(
    [],
  );
  const [pendingFollowIds, setPendingFollowIds] = React.useState<string[]>([]);
  const [followedIds, setFollowedIds] = React.useState<string[]>([]);

  const viewerUserId = session?.userId;

  React.useEffect(() => {
    if (backendMode !== "supabase" || !viewerUserId) return;
    let active = true;

    Promise.all([
      socialService.globalExploreSearch("", "hashtags", 5),
      socialService.getFollowSuggestions(4),
      socialService.listEvents("All", "", true),
    ])
      .then(([searchRes, sugList, eventList]) => {
        if (!active) return;
        setTrendingTags(searchRes.hashtags ?? []);
        setSuggestions(sugList ?? []);
        setUpcomingEvents((eventList ?? []).slice(0, 2));
      })
      .catch(() => {
        // Keep graceful empty lists on transient errors
      });

    return () => {
      active = false;
    };
  }, [backendMode, viewerUserId]);

  const handleFollowSuggestion = async (person: FollowSuggestionItem) => {
    setPendingFollowIds((prev) => [...prev, person.id]);
    try {
      const res = await socialService.followUser(person.id);
      if (res.action === "requested") {
        setSuggestions((prev) =>
          prev.map((item) =>
            item.id === person.id ? { ...item, requestedByMe: true } : item,
          ),
        );
        toast({
          title: "Follow request sent",
          description: `@${person.username} has a private profile.`,
        });
      } else {
        setFollowedIds((prev) => [...prev, person.id]);
        toast({
          title: `Following @${person.username}`,
          description: "Their public posts now appear in your Following feed.",
          tone: "romance",
        });
      }
    } catch (error) {
      toast({
        title: "Could not follow",
        description:
          error instanceof Error ? error.message : "Please try again shortly.",
      });
    } finally {
      setPendingFollowIds((prev) => prev.filter((id) => id !== person.id));
    }
  };

  return (
    <aside
      aria-label="Campus activity sidebar"
      className="hidden xl:block xl:w-80 xl:shrink-0"
    >
      <div className="sticky top-20 space-y-4">
        {/* Trending Hashtags / Topics */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame
                className="h-4 w-4 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Trending Tags
              </h2>
            </div>
            <Link
              href={SITE_CONFIG.routes.explore}
              className="text-xs font-semibold text-[var(--accent-rose)] hover:underline"
            >
              Explore
            </Link>
          </div>
          {backendMode === "supabase" ? (
            trendingTags.length > 0 ? (
              <div className="space-y-1.5">
                {trendingTags.map((tag) => (
                  <Link
                    key={tag.name}
                    href={`${SITE_CONFIG.routes.search}?q=${encodeURIComponent(`#${tag.name}`)}`}
                    className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors hover:bg-[var(--bg-surface)]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <Hash className="h-3.5 w-3.5 text-[var(--accent-rose)]" aria-hidden="true" />
                      #{tag.name}
                    </span>
                    <Badge variant="default">{tag.postCount} posts</Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Use #hashtags in campus posts to start a live trend.
              </p>
            )
          ) : (
            <div className="space-y-2">
              {MOCK_TRENDING_TOPICS.map((topic) => (
                <div
                  key={topic.id}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {topic.tag}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {topic.category}
                    </p>
                  </div>
                  <Badge>{topic.postsCountLabel}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Suggested Students to Follow */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Suggested People
            </h2>
            <Link
              href={SITE_CONFIG.routes.explore}
              className="text-xs font-semibold text-[var(--accent-rose)] hover:underline"
            >
              Find more
            </Link>
          </div>
          {backendMode === "supabase" ? (
            suggestions.length > 0 ? (
              <div className="space-y-2.5">
                {suggestions.map((person) => {
                  const isDone = followedIds.includes(person.id);
                  const isBusy = pendingFollowIds.includes(person.id);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-2.5"
                    >
                      <Link
                        href={`${SITE_CONFIG.routes.profile}/${person.username}`}
                        className="flex min-w-0 items-center gap-2.5"
                      >
                        <Avatar
                          src={person.avatarPath ?? undefined}
                          alt={person.displayName}
                          initials={getInitials(person.displayName)}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)] hover:underline">
                            {person.displayName}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            @{person.username}
                            {person.sharedInterestsCount > 0
                              ? ` • ${person.sharedInterestsCount} shared`
                              : ""}
                          </p>
                        </div>
                      </Link>
                      <Button
                        variant={isDone || person.requestedByMe ? "secondary" : "primary"}
                        size="sm"
                        disabled={isDone || person.requestedByMe || isBusy}
                        isLoading={isBusy}
                        onClick={() => void handleFollowSuggestion(person)}
                      >
                        {isDone ? (
                          "Following"
                        ) : person.requestedByMe ? (
                          "Requested"
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            Follow
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Explore campus search to connect with new students.
              </p>
            )
          ) : (
            <div className="space-y-2">
              {SUGGESTED_PROFILES.slice(0, 3).map((person) => (
                <div key={person.id} className="text-xs text-[var(--text-secondary)]">
                  {person.name} (@{person.handle})
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Upcoming Campus Events */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar
                className="h-4 w-4 text-[var(--accent-coral)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Upcoming Events
              </h2>
            </div>
            <Link
              href={SITE_CONFIG.routes.events}
              className="text-xs font-semibold text-[var(--accent-rose)] hover:underline"
            >
              View all
            </Link>
          </div>
          {backendMode === "supabase" ? (
            upcomingEvents.length > 0 ? (
              <div className="space-y-2.5">
                {upcomingEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    href={SITE_CONFIG.routes.events}
                    className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3 transition-colors hover:border-[var(--border-romantic)]"
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {ev.eventDate} • {ev.startTime} • {ev.generalVenue}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <Badge variant="coral">{ev.category}</Badge>
                      <span className="text-[var(--accent-rose)]">
                        {ev.rsvpCount} going
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                No public meetups posted yet.{" "}
                <Link
                  href={SITE_CONFIG.routes.events}
                  className="font-semibold text-[var(--accent-rose)] hover:underline"
                >
                  Host one
                </Link>
              </p>
            )
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Quad Acoustic Session • Fri 7:00 PM
            </p>
          )}
        </Card>

        {/* Campus Circles Quick Link */}
        <Card variant="romance" className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-rose)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Campus Circles</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Join text-first interest circles for music, tech, books, fitness, or late-night discussions.
          </p>
          <Button variant="secondary" size="sm" className="mt-3 w-full" asChild>
            <Link href={SITE_CONFIG.routes.circles}>
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Browse Circles
            </Link>
          </Button>
        </Card>
      </div>
    </aside>
  );
}

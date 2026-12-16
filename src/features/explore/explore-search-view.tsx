"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Flame,
  Hash,
  Search,
  SearchX,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utilities/formatters";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { socialService } from "@/services/social/social.service";
import type { ExploreSearchCategory, ExploreSearchResult } from "@/types";

export function ExploreSearchView({
  initialTitle = "Explore & Campus Search",
}: {
  initialTitle?: string;
}) {
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const urlTab =
    (searchParams.get("tab") as ExploreSearchCategory) || "all";

  return (
    <ExploreSearchInner
      key={`${urlQ}:${urlTab}`}
      initialTitle={initialTitle}
      initialQuery={urlQ}
      initialCategory={urlTab}
    />
  );
}

function ExploreSearchInner({
  initialTitle,
  initialQuery,
  initialCategory,
}: {
  initialTitle: string;
  initialQuery: string;
  initialCategory: ExploreSearchCategory;
}) {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [query, setQuery] = React.useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = React.useState(initialQuery);
  const [category, setCategory] =
    React.useState<ExploreSearchCategory>(initialCategory);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<ExploreSearchResult>({
    people: [],
    posts: [],
    hashtags: [],
    confessions: [],
    circles: [],
    events: [],
    interests: [],
  });
  const [followedMap, setFollowedMap] = React.useState<Record<string, boolean>>(
    {},
  );
  const [requestedMap, setRequestedMap] = React.useState<Record<string, boolean>>(
    {},
  );

  // 250ms debounced search
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const currentKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${category}:${debouncedQuery}`
      : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  React.useEffect(() => {
    if (!currentKey) return;
    let active = true;
    socialService
      .globalExploreSearch(debouncedQuery, category, 12)
      .then((res) => {
        if (!active) return;
        setResult(res);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [category, currentKey, debouncedQuery]);

  const handleFollowToggle = async (
    targetId: string,
    username: string,
    currentlyFollowing: boolean,
  ) => {
    try {
      if (currentlyFollowing) {
        await socialService.unfollowUser(targetId);
        setFollowedMap((prev) => ({ ...prev, [targetId]: false }));
      } else {
        const res = await socialService.followUser(targetId);
        if (res.action === "requested") {
          setRequestedMap((prev) => ({ ...prev, [targetId]: true }));
          toast({ title: `Follow request sent to @${username}` });
        } else {
          setFollowedMap((prev) => ({ ...prev, [targetId]: true }));
          toast({ title: `Following @${username}`, tone: "romance" });
        }
      }
    } catch (error) {
      toast({
        title: "Follow update failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const totalMatches =
    result.people.length +
    result.posts.length +
    result.hashtags.length +
    result.confessions.length +
    result.circles.length +
    result.events.length +
    result.interests.length;

  return (
    <div className="space-y-5">
      <Card variant="romance" className="p-5 sm:p-6">
        <Badge variant="romantic">Universal Campus Index</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
          {initialTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search students, posts, hashtags, anonymous confessions, Campus Circles, interests, and public events.
        </p>

        <div className="mt-4">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by username, name, #hashtag, circle topic, interest, or event..."
            startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
      </Card>

      <Tabs
        value={category}
        onValueChange={(v) => setCategory(v as ExploreSearchCategory)}
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="people">People ({result.people.length})</TabsTrigger>
          <TabsTrigger value="posts">Posts ({result.posts.length})</TabsTrigger>
          <TabsTrigger value="hashtags">Tags ({result.hashtags.length})</TabsTrigger>
          <TabsTrigger value="circles">Circles ({result.circles.length})</TabsTrigger>
          <TabsTrigger value="events">Events ({result.events.length})</TabsTrigger>
          <TabsTrigger value="confessions">
            Confessions ({result.confessions.length})
          </TabsTrigger>
          <TabsTrigger value="interests">Interests</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
      ) : totalMatches === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No public results match your search"
          description="Try another keyword, clear hashtags, or switch category tabs."
          action={
            query ? (
              <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                Clear Search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {/* People */}
          {result.people.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                People
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {result.people.map((person) => {
                  const isFollowing =
                    followedMap[person.id] ?? person.isFollowing;
                  const isRequested = requestedMap[person.id] ?? false;
                  const isSelf = session?.userId === person.id;

                  return (
                    <Card
                      key={person.id}
                      className="flex items-center justify-between gap-3 p-4"
                    >
                      <Link
                        href={`${SITE_CONFIG.routes.profile}/${person.username}`}
                        className="flex min-w-0 items-center gap-3"
                      >
                        <Avatar
                          src={person.avatarPath ?? undefined}
                          alt={person.displayName}
                          initials={getInitials(person.displayName)}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-[var(--text-primary)] hover:underline">
                              {person.displayName}
                            </p>
                            {person.isPrivate ? (
                              <Badge variant="default">Private</Badge>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            @{person.username} • {person.followersCount} followers
                          </p>
                          {person.bio ? (
                            <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                              {person.bio}
                            </p>
                          ) : null}
                        </div>
                      </Link>
                      {!isSelf ? (
                        <Button
                          variant={isFollowing || isRequested ? "secondary" : "primary"}
                          size="sm"
                          onClick={() =>
                            void handleFollowToggle(
                              person.id,
                              person.username,
                              isFollowing,
                            )
                          }
                        >
                          {isFollowing ? (
                            "Following"
                          ) : isRequested ? (
                            "Requested"
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              Follow
                            </>
                          )}
                        </Button>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Trending Hashtags */}
          {result.hashtags.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Hashtags
              </h2>
              <div className="flex flex-wrap gap-2">
                {result.hashtags.map((tag) => (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => {
                      setQuery(`#${tag.name}`);
                      setCategory("posts");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <Hash className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                    #{tag.name}
                    <span className="text-[var(--text-muted)]">
                      ({tag.postCount})
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {/* Circles */}
          {result.circles.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Campus Circles
                </h2>
                <Link
                  href={SITE_CONFIG.routes.circles}
                  className="text-xs font-semibold text-[var(--accent-rose)] hover:underline"
                >
                  Open Circles
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {result.circles.map((circle) => (
                  <Card key={circle.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="violet">{circle.category}</Badge>
                        <h3 className="mt-2 font-display text-sm font-semibold text-[var(--text-primary)]">
                          {circle.name}
                        </h3>
                      </div>
                      <Badge variant="default">
                        {circle.membersCount} members
                      </Badge>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {circle.description}
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      asChild
                    >
                      <Link href={`${SITE_CONFIG.routes.circles}?circle=${circle.id}`}>
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {circle.isMember ? "Open Circle" : "View Circle"}
                      </Link>
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* Events */}
          {result.events.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Upcoming Events
                </h2>
                <Link
                  href={SITE_CONFIG.routes.events}
                  className="text-xs font-semibold text-[var(--accent-rose)] hover:underline"
                >
                  View Events
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {result.events.map((ev) => (
                  <Card key={ev.id} className="p-4">
                    <Badge variant="coral">{ev.category}</Badge>
                    <h3 className="mt-2 font-display text-sm font-semibold text-[var(--text-primary)]">
                      {ev.title}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {ev.eventDate} • {ev.startTime} • {ev.generalVenue}
                    </p>
                    <p className="mt-2 text-xs font-medium text-[var(--accent-rose)]">
                      {ev.rsvpCount} attending
                    </p>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* Posts */}
          {result.posts.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Posts
              </h2>
              <div className="space-y-2.5">
                {result.posts.map((post) => (
                  <Card key={post.id} className="p-4">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        href={`${SITE_CONFIG.routes.profile}/${post.authorUsername}`}
                        className="font-semibold text-[var(--text-primary)] hover:underline"
                      >
                        {post.authorDisplayName} (@{post.authorUsername})
                      </Link>
                      <span className="text-[var(--text-muted)]">
                        {formatRelativeLabel(post.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      {post.content}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-[var(--text-muted)]">
                      <Badge variant="default">{post.mood}</Badge>
                      <span>{post.reactionsCount} reactions</span>
                      <span>{post.commentsCount} comments</span>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* Confessions */}
          {result.confessions.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Anonymous Confessions
              </h2>
              <div className="space-y-2.5">
                {result.confessions.map((conf) => (
                  <Card key={conf.id} className="p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-rose)]">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        {conf.anonymousDisplayName}
                      </span>
                      <Badge variant="romantic">{conf.category}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      {conf.content}
                    </p>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {/* Popular Interests */}
          {result.interests.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Popular Interests
              </h2>
              <div className="flex flex-wrap gap-2">
                {result.interests.map((interest) => (
                  <Badge key={interest.id} variant="default">
                    <Sparkles className="mr-1 h-3 w-3 text-[var(--accent-rose)]" />
                    {interest.name} ({interest.memberCount})
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

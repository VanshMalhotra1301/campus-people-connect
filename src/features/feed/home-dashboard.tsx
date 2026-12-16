"use client";

import * as React from "react";
import Link from "next/link";
import { Compass, Flame, Plus, SearchX, Sparkles, Users } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PostCardSkeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_CONFIG } from "@/config/site";
import { ProfileCompletionCard } from "@/features/profiles/profile-completion-card";
import { StoriesRow } from "@/features/stories/stories-row";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { filterPostsByTabAndQuery } from "@/services/feed.service";
import { socialFeedService } from "@/services/feed/feed.service";
import { socialService } from "@/services/social/social.service";
import { useStudentUI } from "@/stores/student-ui.store";
import type {
  CampusEvent,
  Confession,
  SocialFeedSortTab,
  SocialPostView,
  StoryAuthorGroup,
  StoryItem,
  TodaysQuestion,
  UserProfile,
} from "@/types";
import { PostCard } from "./post-card";
import { SocialPostCard } from "./social-post-card";

interface HomeDashboardProps {
  currentUser: UserProfile;
  stories: StoryItem[];
  trendingConfessions: Confession[];
  suggestedProfiles: UserProfile[];
  todaysQuestion: TodaysQuestion;
  upcomingEvent: CampusEvent;
}

export function HomeDashboard({
  currentUser,
  stories,
}: HomeDashboardProps) {
  const {
    backendMode,
    session,
    profile: authProfile,
    privateProfile,
    account,
  } = useAuth();
  const { toast } = useToast();
  const {
    posts: demoPosts,
    activeSocialTab,
    setActiveSocialTab,
    searchQuery,
    setSearchQuery,
    setCreatePostOpen,
    feedRevision,
    toggleLikePost,
    toggleBookmarkPost,
  } = useStudentUI();

  const [socialPosts, setSocialPosts] = React.useState<SocialPostView[]>([]);
  const [liveStoryGroups, setLiveStoryGroups] = React.useState<
    StoryAuthorGroup[]
  >([]);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);

  const currentFeedKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${activeSocialTab}:${searchQuery}:${feedRevision}`
      : "demo";
  const loadingFeed =
    backendMode === "supabase" && Boolean(session) && loadedKey !== currentFeedKey;

  const activeName =
    authProfile?.displayName.split(" ")[0] ?? currentUser.name.split(" ")[0];
  const activeCommunityLabel =
    authProfile?.college?.universityName || "Independent Student Community";

  React.useEffect(() => {
    if (backendMode !== "supabase" || !session) {
      return;
    }

    let cancelled = false;
    Promise.all([
      socialFeedService.getFeed({
        viewerUserId: session.userId,
        tab: activeSocialTab,
        limit: 8,
        searchQuery,
      }),
      socialService.getActiveStoriesTray().catch(() => [] as StoryAuthorGroup[]),
    ])
      .then(([page, groups]) => {
        if (cancelled) return;
        setSocialPosts(page.items);
        setCursor(page.nextCursor);
        setHasMore(page.hasMore);
        setLiveStoryGroups(groups);
        setLoadedKey(currentFeedKey);
      })
      .catch(() => {
        if (cancelled) return;
        setSocialPosts([]);
        setHasMore(false);
        setLoadedKey(currentFeedKey);
      });

    return () => {
      cancelled = true;
    };
  }, [backendMode, session, activeSocialTab, searchQuery, currentFeedKey]);

  const loadMore = React.useCallback(async () => {
    if (
      backendMode !== "supabase" ||
      !session ||
      !hasMore ||
      !cursor ||
      loadingMore
    ) {
      return;
    }

    setLoadingMore(true);
    try {
      const page = await socialFeedService.getFeed({
        viewerUserId: session.userId,
        tab: activeSocialTab,
        limit: 8,
        cursorCreatedAt: cursor,
        searchQuery,
      });
      setSocialPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const item of page.items) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      toast({
        title: "Could not load more posts",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setLoadingMore(false);
    }
  }, [backendMode, session, hasMore, cursor, loadingMore, activeSocialTab, searchQuery, toast]);

  // Infinite scroll observer
  React.useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const demoVisiblePosts = React.useMemo(
    () =>
      filterPostsByTabAndQuery(
        demoPosts,
        activeSocialTab === "following" ? "following" : "for-you",
        searchQuery,
      ),
    [demoPosts, activeSocialTab, searchQuery],
  );

  return (
    <div className="space-y-5">
      {/* 1. Welcome Banner */}
      <Card variant="romance" className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {activeCommunityLabel}
              </Badge>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {backendMode === "supabase" ? "Live Supabase Feed" : "Demo Mode"}
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Evening pulse, {activeName}.
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Share campus moments, vote on polls, or jump over to the anonymous
              confession wall.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              onClick={() => setCreatePostOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Post
            </Button>
            <Button variant="secondary" size="md" asChild>
              <Link href={SITE_CONFIG.routes.confessions}>
                <Flame
                  className="h-4 w-4 text-[var(--accent-rose)]"
                  aria-hidden="true"
                />
                Confessions
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      {/* Onboarding & Profile Completion Checklist */}
      {authProfile ? (
        <div className="space-y-2">
          {account && !account.onboardingCompleted ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75 px-4 py-3 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Finish your onboarding wizard to personalize your profile.
              </span>
              <Button variant="primary" size="sm" asChild>
                <Link href={SITE_CONFIG.routes.onboarding}>
                  Complete Onboarding
                </Link>
              </Button>
            </div>
          ) : null}
          <ProfileCompletionCard
            profile={authProfile}
            preferences={privateProfile?.preferences}
            compact
          />
        </div>
      ) : null}

      {/* 2. Live Text-Only Story Tray */}
      <StoriesRow stories={stories} liveGroups={liveStoryGroups} />

      {/* 3. Feed Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeSocialTab}
          onValueChange={(value) => setActiveSocialTab(value as SocialFeedSortTab)}
        >
          <TabsList>
            <TabsTrigger value="for-you">For You</TabsTrigger>
            <TabsTrigger value="following">Following</TabsTrigger>
            <TabsTrigger value="latest">Latest</TabsTrigger>
            <TabsTrigger value="trending">Trending</TabsTrigger>
          </TabsList>
        </Tabs>

        {searchQuery ? (
          <div className="flex items-center gap-2 rounded-full border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] px-3 py-1 text-xs text-[var(--text-primary)]">
            <span>Search: &ldquo;{searchQuery}&rdquo;</span>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="cursor-pointer font-semibold text-[var(--accent-rose)] hover:underline"
            >
              Clear
            </button>
          </div>
        ) : null}
      </div>

      {/* 4. Feed Content */}
      {backendMode === "supabase" ? (
        loadingFeed ? (
          <div className="space-y-4">
            <PostCardSkeleton />
            <PostCardSkeleton />
          </div>
        ) : socialPosts.length === 0 ? (
          <EmptyState
            icon={
              searchQuery
                ? SearchX
                : activeSocialTab === "following"
                  ? Users
                  : Sparkles
            }
            title={
              searchQuery
                ? "No posts match your search"
                : activeSocialTab === "following"
                  ? "Your Following feed is quiet"
                  : "No posts published yet"
            }
            description={
              searchQuery
                ? "Try clearing your search keyword or exploring all tags."
                : activeSocialTab === "following"
                  ? "Follow fellow students on Explore or publish a post yourself to see their updates here."
                  : "Be the first student to publish a campus text post or poll to VYBE."
            }
            action={
              searchQuery ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Clear Search
                </Button>
              ) : activeSocialTab === "following" ? (
                <Button variant="primary" size="sm" asChild>
                  <Link href={SITE_CONFIG.routes.explore}>
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    Explore Students
                  </Link>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setCreatePostOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create First Post
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {socialPosts.map((post) => (
              <SocialPostCard
                key={post.id}
                post={post}
                onPostUpdated={(updated) =>
                  setSocialPosts((prev) =>
                    prev.map((p) => (p.id === updated.id ? updated : p)),
                  )
                }
                onPostDeleted={(postId) =>
                  setSocialPosts((prev) => prev.filter((p) => p.id !== postId))
                }
              />
            ))}

            {hasMore ? (
              <div ref={loadMoreRef} className="flex justify-center pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={loadingMore}
                  onClick={() => void loadMore()}
                >
                  Load more posts
                </Button>
              </div>
            ) : null}
          </div>
        )
      ) : demoVisiblePosts.length > 0 ? (
        <div className="space-y-4">
          {demoVisiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onToggleLike={toggleLikePost}
              onToggleBookmark={toggleBookmarkPost}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title="No sample posts match your filter"
          description="Clear your search filter to see all demo posts."
        />
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Search,
  Star,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utilities/formatters";
import { useAuth } from "@/providers/auth-provider";
import { socialService } from "@/services/social/social.service";
import type {
  CloseFriendUser,
  FollowConnectionUser,
  FollowRequestUser,
} from "@/types";

export function FollowerSettingsView() {
  const { backendMode, session } = useAuth();
  const { toast } = useToast();

  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  const [incoming, setIncoming] = React.useState<FollowRequestUser[]>([]);
  const [outgoing, setOutgoing] = React.useState<FollowRequestUser[]>([]);
  const [followers, setFollowers] = React.useState<FollowConnectionUser[]>([]);
  const [following, setFollowing] = React.useState<FollowConnectionUser[]>([]);
  const [closeFriends, setCloseFriends] = React.useState<CloseFriendUser[]>([]);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey =
    backendMode === "supabase" && session
      ? `${session.userId}:${debouncedSearch}:${refreshTick}`
      : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  const loadAll = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentKey || !session) return;
    let active = true;
    Promise.all([
      socialService.getFollowRequestsOverview(),
      socialService.listFollowConnections(
        session.userId,
        "followers",
        debouncedSearch,
        60,
      ),
      socialService.listFollowConnections(
        session.userId,
        "following",
        debouncedSearch,
        60,
      ),
      socialService.listCloseFriends(),
    ])
      .then(([reqs, followersRes, followingRes, cfList]) => {
        if (!active) return;
        setIncoming(reqs.incoming);
        setOutgoing(reqs.outgoing);
        setFollowers(followersRes.items);
        setFollowing(followingRes.items);
        setCloseFriends(cfList);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, debouncedSearch, session]);

  const handleRespondRequest = async (
    requestId: string,
    decision: "accept" | "decline" | "cancel",
  ) => {
    try {
      await socialService.respondFollowRequest(requestId, decision);
      toast({
        title:
          decision === "accept"
            ? "Follow request accepted"
            : decision === "decline"
              ? "Follow request declined"
              : "Follow request cancelled",
        tone: decision === "accept" ? "romance" : "default",
      });
      await loadAll();
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleToggleCloseFriend = async (
    userId: string,
    username: string,
    currentlyCloseFriend: boolean,
  ) => {
    try {
      await socialService.manageCloseFriend(
        userId,
        currentlyCloseFriend ? "remove" : "add",
      );
      toast({
        title: currentlyCloseFriend
          ? `Removed @${username} from Close Friends`
          : `Added @${username} to Close Friends`,
        tone: "romance",
      });
      await loadAll();
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Social Network & Close Friends"
        title="Followers, Requests & Close Friends"
        description="Approve private follow requests, remove followers, and curate your private Close Friends list for restricted text stories."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.settings}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Settings
            </Link>
          </Button>
        }
      />

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search your followers or following..."
        startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
      />

      {loading ? (
        <Skeleton className="h-64 w-full rounded-3xl" />
      ) : (
        <Tabs defaultValue="requests" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="requests">
              Requests ({incoming.length})
            </TabsTrigger>
            <TabsTrigger value="followers">
              Followers ({followers.length})
            </TabsTrigger>
            <TabsTrigger value="following">
              Following ({following.length})
            </TabsTrigger>
            <TabsTrigger value="close-friends">
              Close Friends ({closeFriends.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="space-y-4">
            <Card className="space-y-3 p-5">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Incoming Follow Requests ({incoming.length})
              </h2>
              {incoming.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No pending follow requests.
                </p>
              ) : (
                <div className="space-y-2">
                  {incoming.map((req) => (
                    <div
                      key={req.requestId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                    >
                      <Link
                        href={`${SITE_CONFIG.routes.profile}/${req.username}`}
                        className="flex items-center gap-2.5"
                      >
                        <Avatar
                          src={req.avatarPath ?? undefined}
                          alt={req.displayName}
                          initials={getInitials(req.displayName)}
                          size="sm"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {req.displayName}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            @{req.username}
                          </p>
                        </div>
                      </Link>
                      <div className="flex gap-1.5">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            void handleRespondRequest(req.requestId, "accept")
                          }
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void handleRespondRequest(req.requestId, "decline")
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {outgoing.length > 0 ? (
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                    Sent Pending Requests ({outgoing.length})
                  </p>
                  <div className="space-y-2">
                    {outgoing.map((req) => (
                      <div
                        key={req.requestId}
                        className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                      >
                        <span className="text-xs font-medium">
                          {req.displayName} (@{req.username})
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void handleRespondRequest(req.requestId, "cancel")
                          }
                        >
                          Cancel
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>
          </TabsContent>

          <TabsContent value="followers" className="space-y-2.5">
            {followers.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No followers match"
                description="Share posts or explore Circles to grow your campus circle."
              />
            ) : (
              followers.map((u) => (
                <Card
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-4"
                >
                  <Link
                    href={`${SITE_CONFIG.routes.profile}/${u.username}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar
                      src={u.avatarPath ?? undefined}
                      alt={u.displayName}
                      initials={getInitials(u.displayName)}
                      size="sm"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {u.displayName}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        @{u.username}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={u.isCloseFriend ? "romantic" : "secondary"}
                      size="sm"
                      onClick={() =>
                        void handleToggleCloseFriend(
                          u.id,
                          u.username,
                          u.isCloseFriend,
                        )
                      }
                    >
                      <Star className="h-3.5 w-3.5" />
                      {u.isCloseFriend ? "Close Friend" : "Add Close Friend"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        void socialService
                          .removeFollower(u.id)
                          .then(() => void loadAll());
                      }}
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="following" className="space-y-2.5">
            {following.length === 0 ? (
              <EmptyState
                icon={Users}
                title="You are not following anyone yet"
                description="Head to Explore to discover fellow students."
              />
            ) : (
              following.map((u) => (
                <Card
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-4"
                >
                  <Link
                    href={`${SITE_CONFIG.routes.profile}/${u.username}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar
                      src={u.avatarPath ?? undefined}
                      alt={u.displayName}
                      initials={getInitials(u.displayName)}
                      size="sm"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {u.displayName}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        @{u.username}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={u.isCloseFriend ? "romantic" : "secondary"}
                      size="sm"
                      onClick={() =>
                        void handleToggleCloseFriend(
                          u.id,
                          u.username,
                          u.isCloseFriend,
                        )
                      }
                    >
                      <Star className="h-3.5 w-3.5" />
                      {u.isCloseFriend ? "Close Friend" : "Add Close Friend"}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        void socialService
                          .unfollowUser(u.id)
                          .then(() => void loadAll());
                      }}
                    >
                      Unfollow
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="close-friends" className="space-y-3">
            <Card variant="romance" className="p-4 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">
                Strictly Private Close Friends List:
              </strong>{" "}
              Other students can never view who belongs to your Close Friends list. Only people listed here see stories set to Close Friends visibility.
            </Card>
            {closeFriends.length === 0 ? (
              <EmptyState
                icon={Star}
                title="Your Close Friends list is empty"
                description="Add followers or people you follow using the Add Close Friend button."
              />
            ) : (
              closeFriends.map((cf) => (
                <Card
                  key={cf.id}
                  className="flex items-center justify-between gap-2 p-4"
                >
                  <Link
                    href={`${SITE_CONFIG.routes.profile}/${cf.username}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar
                      src={cf.avatarPath ?? undefined}
                      alt={cf.displayName}
                      initials={getInitials(cf.displayName)}
                      size="sm"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {cf.displayName}
                        </p>
                        <Badge variant="romantic">Close Friend</Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        @{cf.username}
                      </p>
                    </div>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      void handleToggleCloseFriend(cf.id, cf.username, true)
                    }
                  >
                    Remove
                  </Button>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

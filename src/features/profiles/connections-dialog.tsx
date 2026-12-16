"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Search, Star, UserMinus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utilities/formatters";
import { socialService } from "@/services/social/social.service";
import type { FollowConnectionUser } from "@/types";

interface ConnectionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetUserId: string;
  targetUsername: string;
  kind: "followers" | "following";
  isOwnProfile?: boolean;
  onChanged?: () => void;
}

export function ConnectionsDialog({
  open,
  onOpenChange,
  targetUserId,
  targetUsername,
  kind,
  isOwnProfile = false,
  onChanged,
}: ConnectionsDialogProps) {
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [restricted, setRestricted] = React.useState(false);
  const [items, setItems] = React.useState<FollowConnectionUser[]>([]);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 200);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey = open
    ? `${targetUserId}:${kind}:${debounced}:${refreshTick}`
    : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  const loadList = React.useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  React.useEffect(() => {
    if (!currentKey) return;
    let active = true;
    socialService
      .listFollowConnections(targetUserId, kind, debounced, 50)
      .then((res) => {
        if (!active) return;
        setRestricted(res.restricted);
        setItems(res.items);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
        setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, debounced, kind, targetUserId]);

  const handleToggleFollow = async (u: FollowConnectionUser) => {
    try {
      if (u.isFollowing) {
        await socialService.unfollowUser(u.id);
      } else {
        await socialService.followUser(u.id);
      }
      await loadList();
      onChanged?.();
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleRemoveFollower = async (u: FollowConnectionUser) => {
    try {
      await socialService.removeFollower(u.id);
      toast({ title: `Removed @${u.username} from followers` });
      await loadList();
      onChanged?.();
    } catch (error) {
      toast({
        title: "Could not remove follower",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  const handleToggleCloseFriend = async (u: FollowConnectionUser) => {
    try {
      await socialService.manageCloseFriend(
        u.id,
        u.isCloseFriend ? "remove" : "add",
      );
      toast({
        title: u.isCloseFriend
          ? `Removed @${u.username} from Close Friends`
          : `Added @${u.username} to Close Friends`,
        tone: "romance",
      });
      await loadList();
    } catch (error) {
      toast({
        title: "Close Friends update failed",
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md vybe-scroll">
        <DialogHeader>
          <DialogTitle className="capitalize">
            @{targetUsername}&apos;s {kind}
          </DialogTitle>
          <DialogDescription>
            {kind === "followers"
              ? "Students who follow this profile."
              : "Students this profile follows."}
          </DialogDescription>
        </DialogHeader>

        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${kind}...`}
          startIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
        />

        {loading ? (
          <div className="space-y-2 py-2">
            <Skeleton className="h-12 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
        ) : restricted ? (
          <div className="py-6 text-center text-xs text-[var(--text-muted)]">
            <Lock className="mx-auto mb-2 h-5 w-5 text-[var(--accent-rose)]" />
            Follow @{targetUsername} to view their {kind}.
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--text-muted)]">
            No {kind} match this search.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
              >
                <Link
                  href={`${SITE_CONFIG.routes.profile}/${u.username}`}
                  onClick={() => onOpenChange(false)}
                  className="flex min-w-0 items-center gap-2.5"
                >
                  <Avatar
                    src={u.avatarPath ?? undefined}
                    alt={u.displayName}
                    initials={getInitials(u.displayName)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)] hover:underline">
                      {u.displayName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      @{u.username}
                    </p>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5">
                  {isOwnProfile ? (
                    <>
                      <Button
                        variant={u.isCloseFriend ? "romantic" : "ghost"}
                        size="sm"
                        title="Toggle Close Friend"
                        onClick={() => void handleToggleCloseFriend(u)}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                      {kind === "followers" ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleRemoveFollower(u)}
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleToggleFollow(u)}
                        >
                          Unfollow
                        </Button>
                      )}
                    </>
                  ) : (
                    <Button
                      variant={u.isFollowing ? "secondary" : "primary"}
                      size="sm"
                      onClick={() => void handleToggleFollow(u)}
                    >
                      {u.isFollowing ? "Following" : "Follow"}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

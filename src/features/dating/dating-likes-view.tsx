"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Send, Sparkles, Star, User } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/config/site";
import { DatingSubnav } from "@/features/dating/dating-subnav";
import { useToast } from "@/hooks/use-toast";
import { datingService } from "@/services/dating/dating.service";
import type { SentSwipeItem } from "@/types";

export function DatingLikesView() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [items, setItems] = React.useState<SentSwipeItem[]>([]);

  React.useEffect(() => {
    let active = true;
    datingService
      .getSentSwipes()
      .then((list) => {
        if (active) {
          setItems(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoading(false);
          toast({
            title: "Could not load sent likes",
            description:
              err instanceof Error ? err.message : "Try refreshing the page.",
            tone: "default",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [toast]);

  return (
    <div className="space-y-6">
      <DatingSubnav
        title="Your Sent Likes & Super Likes"
        subtitle="Track the interest you have expressed in Discover. Unreciprocated incoming likes from other students remain private."
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No sent likes recorded yet"
          description="Swipe right or tap Super Like in Discover to start expressing interest."
          action={
            <Button asChild>
              <Link href={SITE_CONFIG.routes.discover}>Open Discover</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Card
              key={item.swipeId}
              className="flex items-center justify-between gap-3 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  src={item.profile.avatarUrl}
                  alt={item.profile.displayName}
                  initials={item.profile.initials}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {item.profile.displayName}
                    {item.profile.age ? `, ${item.profile.age}` : ""}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    @{item.profile.username} •{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={
                        item.actionType === "super_like" ? "violet" : "romantic"
                      }
                    >
                      {item.actionType === "super_like" ? (
                        <Star className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Heart className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>
                        {item.actionType === "super_like"
                          ? "Super Like"
                          : "Liked"}
                      </span>
                    </Badge>
                    {item.isMatched ? (
                      <Badge variant="romantic">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>Matched</span>
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>

              <Button variant="secondary" size="sm" asChild>
                <Link
                  href={`${SITE_CONFIG.routes.discoverProfile}/${item.profile.username}`}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Profile</span>
                </Link>
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  FileText,
  Heart,
  MessageCircle,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { socialService } from "@/services/social/social.service";
import type { PersonalActivityItem, PersonalActivityKind } from "@/types";

function iconForKind(kind: PersonalActivityItem["kind"]) {
  if (kind === "post") return FileText;
  if (kind === "comment") return MessageCircle;
  if (kind === "follower") return UserPlus;
  if (kind === "circle") return Users;
  if (kind === "story") return Sparkles;
  return Heart;
}

export function ActivityView() {
  const { backendMode, session } = useAuth();
  const [filter, setFilter] = React.useState<PersonalActivityKind>("all");
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<PersonalActivityItem[]>([]);

  const currentKey =
    backendMode === "supabase" && session ? `${session.userId}:${filter}` : null;
  const loading = Boolean(currentKey && loadedKey !== currentKey);

  React.useEffect(() => {
    if (!currentKey) return;
    let active = true;
    socialService
      .getPersonalActivity(filter, 50)
      .then((list) => {
        if (!active) return;
        setItems(list);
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
  }, [currentKey, filter]);

  return (
    <div className="space-y-5">
      <Card variant="romance" className="p-5 sm:p-6">
        <Badge variant="romantic">Private to Your Account</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
          Personal Activity History
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Track your own recent posts, comments, reactions, new followers, mutual matches, circle joins, and stories.
        </p>
      </Card>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as PersonalActivityKind)}
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="post">Posts</TabsTrigger>
          <TabsTrigger value="comment">Comments</TabsTrigger>
          <TabsTrigger value="reaction">Reactions</TabsTrigger>
          <TabsTrigger value="follower">Followers</TabsTrigger>
          <TabsTrigger value="match">Matches</TabsTrigger>
          <TabsTrigger value="circle">Circles</TabsTrigger>
          <TabsTrigger value="story">Stories</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recorded activity for this filter"
          description="As you post, comment, follow students, join circles, or post text stories, your timeline builds here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = iconForKind(item.kind);
            return (
              <Link key={item.id} href={item.href} className="block">
                <Card className="flex items-start gap-3 p-4 transition-colors hover:border-[var(--border-romantic)]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatRelativeLabel(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                      {item.summary}
                    </p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

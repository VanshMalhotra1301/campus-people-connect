"use client";

import * as React from "react";
import { Check, Plus, Users } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { CampusCommunity } from "@/types";

export function CommunitiesView({
  communities,
}: {
  communities: CampusCommunity[];
}) {
  const { toast } = useToast();
  const [joinedIds, setJoinedIds] = React.useState<string[]>(
    communities.filter((c) => c.isJoined).map((c) => c.id),
  );

  const toggleJoin = (id: string, name: string) => {
    const joined = joinedIds.includes(id);
    setJoinedIds((prev) =>
      joined ? prev.filter((item) => item !== id) : [...prev, id],
    );
    toast({
      title: joined ? `Left ${name}` : `Joined ${name}`,
      description: "Community membership preview updated locally.",
      tone: "romance",
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Campus Circles"
        title="Student clubs & micro-communities"
        description="Find niche study groups, creative collectives, and dorm circles inside Northbridge University."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {communities.map((community) => {
          const joined = joinedIds.includes(community.id);
          return (
            <Card key={community.id} interactive className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      community.accentColor === "rose"
                        ? "romantic"
                        : community.accentColor
                    }
                  >
                    {community.category}
                  </Badge>
                  <span className="text-xs text-[var(--text-muted)]">
                    {community.activeTodayCount} active today
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[var(--text-primary)]">
                  {community.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {community.description}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {community.membersCount} students
                </span>
                <Button
                  variant={joined ? "romantic" : "primary"}
                  size="sm"
                  onClick={() => toggleJoin(community.id, community.name)}
                >
                  {joined ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Joined
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Join Circle
                    </>
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <EmptyState
        icon={Users}
        badgeLabel="Phase 2 Feature"
        title="Launch a student community"
        description="Student-created clubs, group chats, and shared event calendars will open once community repositories connect in Phase 2."
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SITE_CONFIG } from "@/config/site";
import { getInitials } from "@/lib/utilities/formatters";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import type { StoryAuthorGroup, StoryItem } from "@/types";
import { StoryCircle } from "./story-circle";

interface StoriesRowProps {
  stories: StoryItem[];
  liveGroups?: StoryAuthorGroup[];
}

export function StoriesRow({ stories, liveGroups }: StoriesRowProps) {
  const { backendMode, profile } = useAuth();

  if (backendMode === "supabase") {
    const groups = liveGroups ?? [];
    return (
      <section
        aria-label="Campus text stories"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-sm)]"
      >
        <div className="mb-2.5 flex items-center justify-between px-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            Campus Stories
          </span>
          <Link
            href={SITE_CONFIG.routes.stories}
            className="text-[11px] font-semibold text-[var(--accent-rose)] hover:underline"
          >
            Open Stories ({groups.reduce((acc, g) => acc + g.stories.length, 0)})
          </Link>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1 vybe-scroll">
          {/* Add Story Pill */}
          <Link
            href={`${SITE_CONFIG.routes.stories}?compose=1`}
            className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]"
          >
            <div className="relative rounded-full border border-dashed border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] p-[3px] transition-transform duration-200 group-hover:scale-105">
              <Avatar
                src={profile?.avatarUrl}
                alt={profile?.displayName ?? "Add Story"}
                initials={profile?.initials ?? "VY"}
                size="lg"
              />
              <span className="vybe-brand-gradient absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--bg-elevated)] text-white">
                <Plus className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <span className="w-full truncate text-[11px] font-medium text-[var(--text-primary)]">
              Your story
            </span>
          </Link>

          {groups.map((group) => (
            <Link
              key={group.userId}
              href={`${SITE_CONFIG.routes.stories}?user=${encodeURIComponent(group.userId)}`}
              className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]"
            >
              <div
                className={cn(
                  "rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105",
                  group.hasUnseen
                    ? "bg-gradient-to-tr from-[var(--accent-coral)] via-[var(--accent-rose)] to-[var(--accent-violet)] shadow-[var(--shadow-glow)]"
                    : "bg-[var(--border-strong)]",
                )}
              >
                <div className="rounded-full bg-[var(--bg-elevated)] p-[2px]">
                  <Avatar
                    src={group.avatarPath ?? undefined}
                    alt={group.displayName}
                    initials={getInitials(group.displayName)}
                    size="lg"
                  />
                </div>
              </div>
              <span
                className={cn(
                  "w-full truncate text-[11px] font-medium",
                  group.hasUnseen
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)]",
                )}
              >
                {group.isOwn ? "My active" : group.displayName.split(" ")[0]}
              </span>
            </Link>
          ))}

          {groups.length === 0 ? (
            <div className="flex items-center px-2 text-xs text-[var(--text-muted)]">
              No active stories yet. Share a 24h text thought, mood, or question!
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Campus stories"
      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-sm)]"
    >
      <div className="mb-2 flex items-center justify-between px-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <Sparkles
            className="h-3.5 w-3.5 text-[var(--accent-rose)]"
            aria-hidden="true"
          />
          Campus Stories
        </span>
        <Link
          href={SITE_CONFIG.routes.stories}
          className="text-[11px] font-semibold text-[var(--accent-rose)] hover:underline"
        >
          Open Story Tray
        </Link>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 vybe-scroll">
        {stories.map((story) => (
          <StoryCircle
            key={story.id}
            story={story}
            isActive={false}
            onSelect={() => {}}
          />
        ))}
      </div>
    </section>
  );
}

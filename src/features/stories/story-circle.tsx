"use client";

import { Plus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { StoryItem } from "@/types";
import { cn } from "@/lib/utilities/cn";

interface StoryCircleProps {
  story: StoryItem;
  isActive?: boolean;
  onSelect?: (story: StoryItem) => void;
}

export function StoryCircle({ story, isActive = false, onSelect }: StoryCircleProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(story)}
      className={cn(
        "group flex w-[74px] shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-1 text-center transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]",
        isActive && "bg-[var(--bg-surface)]",
      )}
    >
      <div className="relative">
        <Avatar
          src={story.avatarUrl}
          alt={story.authorName}
          initials={story.initials}
          size="lg"
          ring={story.isOwnStory ? "none" : story.hasUnseen ? "story" : "seen"}
        />
        {story.isOwnStory ? (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] vybe-brand-gradient text-white shadow-sm">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <span className="w-full truncate text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
        {story.authorName}
      </span>
    </button>
  );
}

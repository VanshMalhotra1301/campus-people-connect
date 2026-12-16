"use client";

import Link from "next/link";
import { Check, Heart, Sparkles, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { UserProfile } from "@/types";
import { cn } from "@/lib/utilities/cn";

interface ProfilePreviewCardProps {
  profile: UserProfile;
  variant?: "compact" | "featured";
  isConnected?: boolean;
  onConnectToggle?: (profileId: string) => void;
  className?: string;
}

export function ProfilePreviewCard({
  profile,
  variant = "compact",
  isConnected = false,
  onConnectToggle,
  className,
}: ProfilePreviewCardProps) {
  if (variant === "compact") {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3 transition-colors hover:border-[var(--border-default)] hover:bg-[var(--bg-surface)]",
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            src={profile.avatarUrl}
            alt={profile.name}
            initials={profile.initials}
            size="md"
            isOnline={profile.isOnline}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/profile/${profile.handle}`}
                className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-rose)]"
              >
                {profile.name}
              </Link>
              {profile.vibeScore ? (
                <span className="shrink-0 rounded-full bg-[var(--accent-rose)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-rose)]">
                  {profile.vibeScore}%
                </span>
              ) : null}
            </div>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {profile.major} • {profile.classYear}
            </p>
          </div>
        </div>

        <Button
          variant={isConnected ? "romantic" : "secondary"}
          size="sm"
          onClick={() => onConnectToggle?.(profile.id)}
          className="shrink-0 px-3"
        >
          {isConnected ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sparked</span>
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Connect</span>
            </>
          )}
        </Button>
      </div>
    );
  }

  return (
    <Card
      variant="romance"
      interactive
      className={cn("overflow-hidden p-5", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Avatar
            src={profile.avatarUrl}
            alt={profile.name}
            initials={profile.initials}
            size="lg"
            ring="story"
            isOnline={profile.isOnline}
          />
          <div>
            <div className="flex items-center gap-2">
              <Link
                href={`/profile/${profile.handle}`}
                className="font-display text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent-rose)]"
              >
                {profile.name}, {profile.age}
              </Link>
              {profile.collegeName ? (
                <Badge variant="violet">{profile.collegeName}</Badge>
              ) : null}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {profile.major} • {profile.classYear}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {profile.mutualCount} mutual campus circles
            </p>
          </div>
        </div>
        {profile.vibeScore ? (
          <Badge variant="romantic">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {profile.vibeScore}% Match
          </Badge>
        ) : null}
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        {profile.bio}
      </p>

      {profile.prompts[0] ? (
        <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
            {profile.prompts[0].question}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
            {profile.prompts[0].answer}
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {profile.interests.slice(0, 4).map((interest) => (
          <Badge key={interest} variant="default">
            {interest}
          </Badge>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-2.5">
        <Button
          variant={isConnected ? "romantic" : "primary"}
          size="sm"
          className="flex-1"
          onClick={() => onConnectToggle?.(profile.id)}
        >
          <Heart
            className={cn("h-3.5 w-3.5", isConnected && "fill-current")}
            aria-hidden="true"
          />
          {isConnected ? "Spark Sent" : "Send Spark"}
        </Button>
        <Badge variant="coral" className="py-1.5">
          {profile.intent}
        </Badge>
      </div>
    </Card>
  );
}

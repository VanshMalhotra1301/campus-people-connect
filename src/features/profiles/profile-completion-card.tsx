"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { calculateProfileCompletion } from "./profile-completion";
import type { StudentProfile, UserPreferences } from "@/types";

interface ProfileCompletionCardProps {
  profile: StudentProfile;
  preferences?: UserPreferences;
  compact?: boolean;
}

export function ProfileCompletionCard({
  profile,
  preferences,
  compact = false,
}: ProfileCompletionCardProps) {
  const result = calculateProfileCompletion(profile, preferences);

  if (compact && result.percentage === 100) {
    return null;
  }

  return (
    <Card variant="romance" className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Profile Completion
            </Badge>
            <span className="font-display text-sm font-bold text-[var(--accent-rose)]">
              {result.percentage}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            {result.percentage === 100
              ? "Your profile is fully dialed in."
              : result.suggestions[0]}
          </p>
        </div>

        {result.sectionBreakdown.find((s) => !s.complete) ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href={result.sectionBreakdown.find((s) => !s.complete)!.href}>
              Finish Setup
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>

      {/* Progress Bar */}
      <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div
          className="h-full rounded-full vybe-brand-gradient transition-all duration-300"
          style={{ width: `${result.percentage}%` }}
        />
      </div>

      {/* Section Checklist */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {result.sectionBreakdown.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-2 text-xs transition-colors hover:border-[var(--border-romantic)]"
          >
            <span className="flex items-center gap-2">
              {item.complete ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 text-[var(--status-success)]"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="h-3.5 w-3.5 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <span
                className={
                  item.complete
                    ? "text-[var(--text-secondary)] line-through"
                    : "font-medium text-[var(--text-primary)]"
                }
              >
                {item.label}
              </span>
            </span>
            <span className="font-mono text-[11px] text-[var(--accent-rose)]">
              +{item.weight}%
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

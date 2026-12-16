import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utilities/cn";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  badgeLabel?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  badgeLabel,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]/70 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)] shadow-[var(--glow-rose)]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      {badgeLabel ? (
        <span className="mb-2 inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {badgeLabel}
        </span>
      ) : null}
      <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

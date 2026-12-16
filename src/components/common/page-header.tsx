import * as React from "react";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  badge?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function PageHeader({
  badge,
  title,
  description,
  action,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:p-6">
      <div>
        {badge ? <Badge variant="romantic">{badge}</Badge> : null}
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          {description}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

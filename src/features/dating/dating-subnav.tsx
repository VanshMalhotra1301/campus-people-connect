"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Heart,
  HeartHandshake,
  Send,
  SlidersHorizontal,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utilities/cn";

const DATING_TABS = [
  {
    href: SITE_CONFIG.routes.discover,
    label: "Discover",
    icon: Compass,
  },
  {
    href: SITE_CONFIG.routes.matches,
    label: "Matches",
    icon: Heart,
  },
  {
    href: SITE_CONFIG.routes.crushLab,
    label: "Crush Lab",
    icon: WandSparkles,
  },
  {
    href: SITE_CONFIG.routes.secretAdmirers,
    label: "Secret Admirers",
    icon: HeartHandshake,
  },
  {
    href: SITE_CONFIG.routes.datingLikes,
    label: "Sent Likes",
    icon: Send,
  },
  {
    href: SITE_CONFIG.routes.datingPreferences,
    label: "Preferences",
    icon: SlidersHorizontal,
  },
];

interface DatingSubnavProps {
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}

export function DatingSubnav({
  title,
  subtitle,
  rightSlot,
}: DatingSubnavProps) {
  const pathname = usePathname();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--border-romantic)] bg-gradient-to-br from-[var(--bg-burgundy-tint)]/80 via-[var(--bg-surface)] to-[var(--bg-elevated)] p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="romantic">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Dating Mode • 18+ Opt-In</span>
            </Badge>
            <Link
              href={SITE_CONFIG.routes.home}
              className="text-xs font-medium text-[var(--text-muted)] underline-offset-4 hover:text-[var(--accent-rose)] hover:underline"
            >
              Switch to Social Feed →
            </Link>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {title}
          </h1>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {subtitle}
          </p>
        </div>
        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>

      <nav
        aria-label="Dating mode navigation"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 vybe-scroll"
      >
        {DATING_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150",
                active
                  ? "border-[var(--border-romantic)] bg-gradient-to-r from-[var(--accent-rose)]/20 to-[var(--accent-violet)]/20 text-[var(--accent-rose)] shadow-sm"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-romantic)] hover:text-[var(--text-primary)]",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import {
  Activity,
  Bell,
  Calendar,
  Compass,
  Flame,
  Heart,
  HeartHandshake,
  Home,
  MessageCircle,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  WandSparkles,
} from "lucide-react";
import type { AppNavItem, NavIconName } from "@/config/navigation";
import { cn } from "@/lib/utilities/cn";

const ICON_MAP: Record<NavIconName, typeof Home> = {
  home: Home,
  search: Search,
  bell: Bell,
  activity: Activity,
  compass: Compass,
  flame: Flame,
  heart: Heart,
  "heart-handshake": HeartHandshake,
  "message-circle": MessageCircle,
  sparkles: Sparkles,
  "wand-sparkles": WandSparkles,
  "sliders-horizontal": SlidersHorizontal,
  users: Users,
  calendar: Calendar,
  user: User,
  settings: Settings,
  shield: Shield,
};

export function NavIcon({
  name,
  className,
}: {
  name: NavIconName;
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}

interface NavItemProps {
  item: AppNavItem;
  isActive: boolean;
  onClick?: () => void;
}

export function NavItem({ item, isActive, onClick }: NavItemProps) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]",
        isActive
          ? "bg-[var(--bg-burgundy-tint)] text-[var(--text-primary)] border border-[var(--border-romantic)] shadow-[var(--shadow-sm)]"
          : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
      )}
    >
      <span className="flex items-center gap-3">
        <NavIcon
          name={item.icon}
          className={cn(
            "h-[18px] w-[18px] transition-colors",
            isActive
              ? "text-[var(--accent-rose)]"
              : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]",
          )}
        />
        <span>{item.label}</span>
      </span>
      {item.badge ? (
        <span
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
            isActive
              ? "vybe-brand-gradient text-white"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
          )}
        >
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function MobileNavItem({ item, isActive }: NavItemProps) {
  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)] rounded-xl",
        isActive ? "text-[var(--accent-rose)]" : "text-[var(--text-muted)]",
      )}
    >
      <span className="relative flex items-center justify-center">
        <NavIcon
          name={item.icon}
          className={cn(
            "h-5 w-5 transition-transform duration-150",
            isActive && "scale-110",
          )}
        />
        {item.badge ? (
          <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full vybe-brand-gradient px-1 text-[9px] font-bold text-white">
            {item.badge}
          </span>
        ) : null}
      </span>
      <span>{item.mobileLabel ?? item.label}</span>
    </Link>
  );
}

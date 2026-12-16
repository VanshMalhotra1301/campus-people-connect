"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Shield, Sparkles } from "lucide-react";
import { VybeLogo } from "@/components/branding/vybe-logo";
import { NavItem } from "@/components/navigation/nav-item";
import { Separator } from "@/components/ui/separator";
import { STUDENT_SIDEBAR_NAV } from "@/config/navigation";
import { SITE_CONFIG } from "@/config/site";
import { useAuth } from "@/providers/auth-provider";

export function LeftSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { backendMode, profile, logout } = useAuth();

  const isDatingSpace =
    pathname.startsWith("/discover") ||
    pathname.startsWith("/matches") ||
    pathname.startsWith("/crush-lab") ||
    pathname.startsWith("/secret-admirers") ||
    pathname.startsWith("/dating");

  const coreNav = STUDENT_SIDEBAR_NAV.filter((item) => item.section === "core");
  const datingNav = STUDENT_SIDEBAR_NAV.filter(
    (item) => item.section === "dating",
  );
  const campusNav = STUDENT_SIDEBAR_NAV.filter(
    (item) => item.section === "campus",
  );
  const accountNav = STUDENT_SIDEBAR_NAV.filter(
    (item) => item.section === "account",
  );

  return (
    <aside
      aria-label="Student sidebar navigation"
      className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-elevated)]/65"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-between overflow-y-auto px-4 py-5 vybe-scroll">
        <div>
          <div className="px-2 pb-4">
            <VybeLogo href={SITE_CONFIG.routes.home} size="md" showTagline />
            <div className="mt-3 flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[11px] font-semibold">
              <Link
                href={SITE_CONFIG.routes.home}
                className={`flex-1 rounded-lg px-2 py-1 text-center transition-colors ${
                  !isDatingSpace
                    ? "bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Social
              </Link>
              <Link
                href={SITE_CONFIG.routes.discover}
                className={`flex-1 rounded-lg px-2 py-1 text-center transition-colors ${
                  isDatingSpace
                    ? "bg-gradient-to-r from-[var(--accent-rose)]/25 to-[var(--accent-violet)]/25 text-[var(--accent-rose)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Dating 18+
              </Link>
            </div>
          </div>

          <nav className="space-y-4">
            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Social Campus
              </p>
              {coreNav.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  isActive={
                    pathname === item.href ||
                    (item.id === "explore" && pathname.startsWith("/search")) ||
                    (item.id === "messages" &&
                      (pathname.startsWith("/messages") ||
                        pathname.startsWith("/message-requests")))
                  }
                />
              ))}
            </div>

            <Separator />

            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-rose)]">
                Dating &amp; Matching
              </p>
              {datingNav.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  isActive={
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`)
                  }
                />
              ))}
            </div>

            <Separator />

            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Community
              </p>
              {campusNav.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  isActive={
                    pathname === item.href ||
                    (item.id === "circles" && pathname.startsWith("/communities"))
                  }
                />
              ))}
            </div>

            <Separator />

            <div className="space-y-1">
              {accountNav.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  isActive={
                    pathname === item.href ||
                    (item.id === "settings" &&
                      pathname.startsWith("/settings")) ||
                    (item.id === "profile" && pathname.startsWith("/profile"))
                  }
                />
              ))}
            </div>
          </nav>
        </div>

        {/* Active Session Card */}
        <div className="mt-6 space-y-2">
          <div className="rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Sparkles
                className="h-4 w-4 shrink-0 text-[var(--accent-rose)]"
                aria-hidden="true"
              />
              <span className="truncate">
                {profile?.college?.universityName ||
                  SITE_CONFIG.communityLabel}
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] leading-relaxed text-[var(--text-secondary)]">
              @{profile?.username ?? "student"} •{" "}
              {backendMode === "supabase" ? "Live Supabase" : "Demo Mode"}
            </p>
          </div>
          <Link
            href={SITE_CONFIG.routes.admin}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Moderation Shell</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              void logout().then(() => router.push(SITE_CONFIG.routes.login));
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

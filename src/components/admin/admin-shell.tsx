"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  Database,
  FileLock,
  Flag,
  HeartHandshake,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  Megaphone,
  Menu,
  MessageSquareWarning,
  Scale,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { ADMIN_NAV_GROUPS, type AdminNavItem } from "@/config/admin-navigation";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utilities/cn";
import { AdminProvider, useAdminSession } from "@/providers/admin-provider";
import type { AdminSessionContext } from "@/types";

const ADMIN_ICON_MAP: Record<AdminNavItem["icon"], typeof LayoutDashboard> = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "shield-alert": ShieldAlert,
  flag: Flag,
  scale: Scale,
  "message-square-warning": MessageSquareWarning,
  "heart-handshake": HeartHandshake,
  lock: Lock,
  "calendar-range": CalendarRange,
  megaphone: Megaphone,
  "bar-chart-3": BarChart3,
  "user-cog": UserCog,
  "key-round": KeyRound,
  "scroll-text": ScrollText,
  "sliders-horizontal": SlidersHorizontal,
  database: Database,
  "file-lock": FileLock,
  layers: Layers,
};

export function AdminShell({
  session,
  email,
  initialBadges,
  authorized,
  missingPermission,
  children,
}: {
  session: AdminSessionContext;
  email: string | null;
  initialBadges: {
    pendingReports: number;
    pendingAppeals: number;
    pendingPrivacyRequests: number;
  };
  authorized: boolean;
  missingPermission?: string;
  children: React.ReactNode;
}) {
  return (
    <AdminProvider session={session} initialBadges={initialBadges}>
      {authorized ? (
        <AdminShellFrame email={email}>{children}</AdminShellFrame>
      ) : (
        <AdminAccessDenied
          email={email}
          roleKey={session.roleKey}
          missingPermission={missingPermission}
        />
      )}
    </AdminProvider>
  );
}

function AdminAccessDenied({
  email,
  roleKey,
  missingPermission,
}: {
  email: string | null;
  roleKey: string | null;
  missingPermission?: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090f] px-4 text-slate-100">
      <div className="w-full max-w-lg rounded-3xl border border-violet-500/25 bg-[#10111a] p-8 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-100">
          Administrative Access Restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {roleKey
            ? `Your administrative role (${roleKey}) does not hold the required permission (${missingPermission ?? "restricted"}) for this section.`
            : "This operations console requires an active VYBE administrative assignment. Student accounts cannot access admin workflows."}
        </p>
        {email ? (
          <p className="mt-3 rounded-xl border border-white/10 bg-[#090a10] px-3 py-2 font-mono text-xs text-slate-400">
            Authenticated as: {email}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          {roleKey ? (
            <Button variant="primary" size="sm" asChild>
              <Link href="/admin">Return to Overview</Link>
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.home}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Student App
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function AdminShellFrame({
  email,
  children,
}: {
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { session, can, badges } = useAdminSession();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState<
    Record<string, boolean>
  >({});

  const visibleGroups = ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.requiredPermission || can(item.requiredPermission),
    ),
  })).filter((g) => g.items.length > 0);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="space-y-4">
      {visibleGroups.map((group) => {
        const isCollapsed = Boolean(collapsedGroups[group.id]);
        return (
          <div key={group.id} className="space-y-1">
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              className="flex w-full cursor-pointer items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 hover:text-slate-200"
            >
              <span>{group.label}</span>
              {isCollapsed ? (
                <ChevronRight className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
            {!isCollapsed ? (
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = ADMIN_ICON_MAP[item.icon];
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                        active
                          ? "border border-violet-500/40 bg-violet-600/20 text-white shadow-[0_0_20px_-8px_rgba(139,92,246,0.6)]"
                          : "border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100",
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-violet-300" : "text-slate-500",
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount > 0 ? (
                        <span className="ml-2 rounded-full bg-rose-500/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                          {badgeCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#08090f] text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Admin Sidebar */}
        <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-violet-500/20 lg:bg-[#0d0e16]">
          <div className="sticky top-0 flex h-screen flex-col justify-between overflow-y-auto px-4 py-5 vybe-scroll">
            <div>
              <Link href="/admin" className="flex items-center gap-2.5 px-2 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-md">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold tracking-tight text-white">
                    VYBE Control Centre
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-widest text-violet-400">
                    Platform Operations
                  </p>
                </div>
              </Link>

              <div className="mb-4 rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/10 to-transparent p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="violet">{session.displayName ?? session.roleKey}</Badge>
                  <span className="font-mono text-[10px] text-slate-400">
                    {session.permissions.length} perms
                  </span>
                </div>
                {email ? (
                  <p className="mt-1.5 truncate font-mono text-[11px] text-slate-400">
                    {email}
                  </p>
                ) : null}
              </div>

              <nav aria-label="Admin Console Navigation">
                {renderSidebarLinks()}
              </nav>
            </div>

            <div className="mt-6 border-t border-white/10 pt-3">
              <Link
                href={SITE_CONFIG.routes.home}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit to Student App</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-violet-500/20 bg-[#0d0e16]/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-3">
              <IconButton
                label="Toggle admin menu"
                variant="ghost"
                size="sm"
                onClick={() => setMobileOpen(true)}
                className="text-slate-300 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </IconButton>
              <div className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="font-mono font-semibold text-slate-200">
                  OPS-CONSOLE
                </span>
                <span className="hidden text-slate-500 sm:inline">
                  • Server-Verified RBAC Active ({session.roleKey})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {badges.pendingReports > 0 && can("reports.review") ? (
                <Link
                  href="/admin/moderation"
                  className="hidden rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold text-rose-300 sm:inline-flex"
                >
                  {badges.pendingReports} pending reports
                </Link>
              ) : null}
              <Button variant="secondary" size="sm" asChild>
                <Link href={SITE_CONFIG.routes.home}>Student App</Link>
              </Button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-violet-500/25 bg-[#0d0e16] p-4 overflow-y-auto vybe-scroll">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-white">
                VYBE Control Centre
              </span>
              <IconButton
                label="Close menu"
                variant="ghost"
                size="sm"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </IconButton>
            </div>
            {renderSidebarLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      ) : null}
    </div>
  );
}

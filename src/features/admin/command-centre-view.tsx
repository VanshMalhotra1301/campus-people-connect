"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Calendar,
  Flag,
  Heart,
  Megaphone,
  MessageCircle,
  RefreshCw,
  Scale,
  ScrollText,
  Search,
  Shield,
  SlidersHorizontal,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminTrendChart } from "@/components/admin/admin-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utilities/cn";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { useAdminSession } from "@/providers/admin-provider";
import { adminService } from "@/services/admin/admin.service";
import type { AdminCommandCentreData } from "@/types";

const RANGE_OPTIONS = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 Days" },
  { days: 30, label: "30 Days" },
  { days: 90, label: "90 Days" },
] as const;

export function CommandCentreView() {
  const { can, setBadges } = useAdminSession();
  const [days, setDays] = React.useState<number>(30);
  const [customStart, setCustomStart] = React.useState("");
  const [customEnd, setCustomEnd] = React.useState("");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [data, setData] = React.useState<AdminCommandCentreData | null>(null);

  const effectiveDays = React.useMemo(() => {
    if (customStart && customEnd) {
      const diff = Math.ceil(
        (new Date(customEnd).getTime() - new Date(customStart).getTime()) /
          86400000,
      );
      if (Number.isFinite(diff) && diff >= 1) {
        return Math.min(365, diff + 1);
      }
    }
    return days;
  }, [customEnd, customStart, days]);

  const currentKey = `${effectiveDays}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getCommandCentre(effectiveDays)
      .then((res) => {
        if (!active) return;
        setData(res);
        setBadges({
          pendingReports: res.metrics.pendingReports,
          pendingAppeals: res.metrics.pendingAppeals,
          pendingPrivacyRequests: res.metrics.pendingPrivacyRequests,
        });
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, effectiveDays, setBadges]);

  const m = data?.metrics;

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-500/25 bg-gradient-to-br from-[#131422] via-[#10111a] to-[#1a1127] p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="violet">Live PostgreSQL Aggregates</Badge>
            <Badge variant="default">Application Telemetry</Badge>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            Admin Command Centre
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Real-time platform metrics derived from Supabase tables. Infrastructure hardware metrics are excluded on this plan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-white/10 bg-[#090a10] p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => {
                  setCustomStart("");
                  setCustomEnd("");
                  setDays(opt.days);
                }}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                  days === opt.days && !customStart
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:text-white",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 w-36 border-white/10 bg-[#090a10] text-xs"
              aria-label="Custom start date"
            />
            <span className="text-xs text-slate-500">to</span>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 w-36 border-white/10 bg-[#090a10] text-xs"
              aria-label="Custom end date"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={loading}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {can("users.view") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/users">
              <Search className="h-3.5 w-3.5 text-violet-400" />
              Search User
            </Link>
          </Button>
        ) : null}
        {can("reports.review") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/moderation">
              <Flag className="h-3.5 w-3.5 text-rose-400" />
              Review Reports ({m?.pendingReports ?? 0})
            </Link>
          </Button>
        ) : null}
        {can("appeals.review") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/appeals">
              <Scale className="h-3.5 w-3.5 text-amber-400" />
              Pending Appeals ({m?.pendingAppeals ?? 0})
            </Link>
          </Button>
        ) : null}
        {can("notifications.publish") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/announcements">
              <Megaphone className="h-3.5 w-3.5 text-violet-400" />
              Publish Announcement
            </Link>
          </Button>
        ) : null}
        {can("admins.manage") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/administrators">
              <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
              Manage Moderators
            </Link>
          </Button>
        ) : null}
        {can("audit_logs.view") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/audit-logs">
              <ScrollText className="h-3.5 w-3.5 text-slate-300" />
              View Audit Logs
            </Link>
          </Button>
        ) : null}
        {can("settings.manage") ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/admin/settings">
              <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" />
              System Settings
            </Link>
          </Button>
        ) : null}
      </div>

      {/* Overview Metrics Grid */}
      {loading && !m ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : m ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile
            label="Total Users"
            value={m.totalUsers}
            sub={`+${m.newRegistrationsToday} today • +${m.newRegistrationsMonth} (30d)`}
            icon={Users}
          />
          <MetricTile
            label="Active Users (DAU / WAU)"
            value={`${m.activeUsersToday} / ${m.activeUsersWeek}`}
            sub="Distinct posters, commenters & messengers"
            icon={Activity}
          />
          <MetricTile
            label="Moderation Queue"
            value={`${m.pendingReports} open`}
            sub={`${m.resolvedReports} resolved • ${m.suspendedAccounts} suspended • ${m.bannedAccounts} banned`}
            icon={Shield}
            highlight={m.pendingReports > 0}
          />
          <MetricTile
            label="Feed & Confessions"
            value={`${m.totalPosts} / ${m.totalConfessions}`}
            sub="Active posts & published confessions"
            icon={Flag}
          />
          <MetricTile
            label="Dating Engine (18+)"
            value={`${m.activeDatingProfiles} opted in`}
            sub={`${m.totalMatches} active mutual matches`}
            icon={Heart}
          />
          <MetricTile
            label="Messaging Volume"
            value={m.messagesInPeriod}
            sub={`${m.activeConversations} active 1:1 conversations (${effectiveDays}d)`}
            icon={MessageCircle}
          />
          <MetricTile
            label="Campus Circles"
            value={m.activeCircles}
            sub="Text-only interest communities"
            icon={Users}
          />
          <MetricTile
            label="Upcoming Events"
            value={m.upcomingEvents}
            sub="Scheduled campus meetups"
            icon={Calendar}
          />
        </div>
      ) : null}

      {/* Real SQL Trend Charts */}
      {data?.series ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AdminTrendChart
            title="New Registrations"
            subtitle="Daily new student signups"
            points={data.series}
            metricKey="registrations"
            barClassName="from-violet-600 to-indigo-400"
          />
          <AdminTrendChart
            title="Social Post Creation"
            subtitle="Daily feed posts"
            points={data.series}
            metricKey="posts"
            barClassName="from-fuchsia-600 to-pink-400"
          />
          <AdminTrendChart
            title="Anonymous Confessions"
            subtitle="Daily anonymous confession submissions"
            points={data.series}
            metricKey="confessions"
            barClassName="from-rose-600 to-orange-400"
          />
          <AdminTrendChart
            title="Mutual Matches"
            subtitle="Daily 18+ dating matches formed"
            points={data.series}
            metricKey="matches"
            barClassName="from-pink-600 to-rose-400"
          />
          <AdminTrendChart
            title="Messaging Volume"
            subtitle="Daily real-time messages (counts only)"
            points={data.series}
            metricKey="messages"
            barClassName="from-cyan-600 to-violet-400"
          />
          <AdminTrendChart
            title="Moderation Reports"
            subtitle="Daily safety reports filed"
            points={data.series}
            metricKey="reports"
            barClassName="from-amber-600 to-rose-500"
          />
        </div>
      ) : null}

      {/* Live Operations Summary */}
      {data?.live ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <h2 className="font-display text-sm font-semibold text-white">
              Latest Registrations &amp; Incoming Reports
            </h2>
            <div className="mt-3 space-y-2">
              {data.live.latestRegistrations.map((u) => (
                <Link
                  key={u.userId}
                  href={can("users.view") ? `/admin/users/${u.userId}` : "/admin"}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-[#090a10] px-3 py-2 text-xs hover:border-violet-500/30"
                >
                  <span className="font-medium text-slate-200">
                    {u.displayName} (@{u.username})
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatRelativeLabel(u.createdAt)}
                  </span>
                </Link>
              ))}
            </div>

            {data.live.latestReports.length > 0 ? (
              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Safety Reports
                </p>
                <div className="space-y-1.5">
                  {data.live.latestReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-[#090a10] px-3 py-2 text-xs"
                    >
                      <span className="text-slate-300">
                        <strong className="text-violet-300">{rep.targetType}</strong> •{" "}
                        {rep.reason}
                      </span>
                      <Badge
                        variant={
                          rep.caseStatus === "pending" ? "romantic" : "default"
                        }
                      >
                        {rep.caseStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <h2 className="font-display text-sm font-semibold text-white">
              Recent Moderator Decisions &amp; App Errors
            </h2>
            {data.live.recentModerationActions.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No recent moderation actions recorded (or hidden for role).
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {data.live.recentModerationActions.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-white/5 bg-[#090a10] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-violet-300">
                        {act.actionTaken} ({act.targetType})
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        by @{act.actorUsername ?? "admin"} •{" "}
                        {formatRelativeLabel(act.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-slate-400">{act.reason}</p>
                  </div>
                ))}
              </div>
            )}

            {data.live.recentErrors.length > 0 ? (
              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Recorded App Errors
                </p>
                <div className="space-y-1.5">
                  {data.live.recentErrors.map((err) => (
                    <div
                      key={err.id}
                      className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-xs text-rose-200"
                    >
                      [{err.severity}] {err.source}: {err.message}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MetricTile({
  label,
  value,
  sub,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: string | number;
  sub: string;
  icon: typeof Users;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-[#10111a] p-4",
        highlight ? "border-rose-500/35" : "border-violet-500/20",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <Icon
          className={cn(
            "h-4 w-4",
            highlight ? "text-rose-400" : "text-violet-400",
          )}
          aria-hidden="true"
        />
      </div>
      <p className="mt-2 font-display text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}

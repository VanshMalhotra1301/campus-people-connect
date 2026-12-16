"use client";

import * as React from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAdminSession } from "@/providers/admin-provider";
import { adminService } from "@/services/admin/admin.service";
import type { AdminAdvancedAnalytics } from "@/types";

const WINDOWS = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 Days" },
  { days: 30, label: "30 Days" },
  { days: 90, label: "90 Days" },
];

export function AnalyticsView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [days, setDays] = React.useState(30);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [analytics, setAnalytics] = React.useState<AdminAdvancedAnalytics | null>(
    null,
  );

  const currentKey = `${days}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getAdvancedAnalytics(days)
      .then((res) => {
        if (!active) return;
        setAnalytics(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Analytics query failed",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, days, toast]);

  const handleExport = (format: "csv" | "json") => {
    window.open(
      `/api/admin/export?days=${days}&format=${format}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Analytics &amp; Platform Insights
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Aggregated PostgreSQL metrics across users, social feed, dating, messaging, communities, and moderation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-violet-500/20 bg-[#10111a] p-1">
            {WINDOWS.map((w) => (
              <button
                key={w.days}
                type="button"
                onClick={() => setDays(w.days)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium transition",
                  days === w.days
                    ? "bg-violet-500/25 text-violet-100"
                    : "text-slate-400 hover:text-slate-200",
                )}
              >
                {w.label}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>

          {can("analytics.export") ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("csv")}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExport("json")}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {loading || !analytics ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <DomainCard
            title="User Growth &amp; Health"
            subtitle="Registered accounts, activity, enforcement"
            rows={[
              ["Total registrations", analytics.userAnalytics.totalRegistrations],
              [`New in ${days}d`, analytics.userAnalytics.newInWindow],
              ["DAU (24h)", analytics.userAnalytics.dau],
              ["WAU (7d)", analytics.userAnalytics.wau],
              ["MAU (30d)", analytics.userAnalytics.mau],
              ["Suspended / banned", analytics.userAnalytics.suspensions],
              ["Deletion requests", analytics.userAnalytics.deletionRequests],
            ]}
          />
          <DomainCard
            title="Social &amp; Confessions"
            subtitle="Window engagement &amp; graph volume"
            rows={[
              [`Posts (${days}d)`, analytics.socialAnalytics.posts],
              [`Comments (${days}d)`, analytics.socialAnalytics.comments],
              [`Reactions (${days}d)`, analytics.socialAnalytics.reactions],
              [`Confessions (${days}d)`, analytics.socialAnalytics.confessions],
              [`Stories (${days}d)`, analytics.socialAnalytics.stories],
              ["Active follow edges", analytics.socialAnalytics.follows],
            ]}
          />
          <DomainCard
            title="Dating &amp; Matching"
            subtitle="Opt-in eligibility, swipes, mutual matches"
            rows={[
              ["Dating opted-in users", analytics.datingAnalytics.optedInCount],
              [`Swipes (${days}d)`, analytics.datingAnalytics.swipesInWindow],
              [
                `Mutual matches (${days}d)`,
                analytics.datingAnalytics.mutualMatchesInWindow,
              ],
              ["Total active matches", analytics.datingAnalytics.activeMatchesTotal],
              [
                "Dating profile reports",
                analytics.datingAnalytics.datingProfileReports,
              ],
            ]}
          />
          <DomainCard
            title="Messaging Safety &amp; Volume"
            subtitle="Aggregated counts (no content exposed)"
            rows={[
              [`Messages (${days}d)`, analytics.messagingAnalytics.messagesInWindow],
              [
                "Active conversations",
                analytics.messagingAnalytics.activeConversations,
              ],
              ["Pending requests", analytics.messagingAnalytics.pendingRequests],
              ["Accepted requests", analytics.messagingAnalytics.acceptedRequests],
              [
                `Reported messages (${days}d)`,
                analytics.messagingAnalytics.reportedMessagesInWindow,
              ],
            ]}
          />
          <DomainCard
            title="Campus Circles &amp; Events"
            subtitle="Group participation &amp; schedules"
            rows={[
              ["Total circles", analytics.communityAnalytics.circlesTotal],
              [
                "Circle memberships",
                analytics.communityAnalytics.circleMemberships,
              ],
              [
                `Circle posts (${days}d)`,
                analytics.communityAnalytics.circlePostsInWindow,
              ],
              ["Upcoming events", analytics.communityAnalytics.upcomingEvents],
              [
                "Event RSVPs (Going)",
                analytics.communityAnalytics.eventRsvpsGoing,
              ],
            ]}
          />
          <DomainCard
            title="Moderation &amp; SLA"
            subtitle="Queue inflow, resolution &amp; appeals"
            rows={[
              [`New reports (${days}d)`, analytics.moderationAnalytics.reportsInWindow],
              ["Currently pending", analytics.moderationAnalytics.pendingReports],
              [
                `Resolved (${days}d)`,
                analytics.moderationAnalytics.resolvedReports,
              ],
              [
                "Avg resolution (hrs)",
                analytics.moderationAnalytics.avgResolutionHours,
              ],
              ["Total appeals", analytics.moderationAnalytics.appealsTotal],
            ]}
          />
        </div>
      )}
    </div>
  );
}

function DomainCard({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: Array<[string, number]>;
}) {
  return (
    <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
      <h2 className="font-display text-sm font-bold text-slate-100">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
      <dl className="mt-4 divide-y divide-violet-500/10 text-xs">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between py-2">
            <dt className="text-slate-400">{label}</dt>
            <dd className="font-mono font-semibold text-violet-200">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

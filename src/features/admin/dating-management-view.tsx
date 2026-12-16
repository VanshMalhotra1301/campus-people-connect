"use client";

import * as React from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Heart, Lock, Search } from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAdminSession } from "@/providers/admin-provider";
import { adminService } from "@/services/admin/admin.service";
import type { AdminDatingOverview } from "@/types";

export function DatingManagementView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [overview, setOverview] = React.useState<AdminDatingOverview | null>(
    null,
  );
  const [toggleTarget, setToggleTarget] = React.useState<{
    userId: string;
    username: string;
    currentlyRestricted: boolean;
  } | null>(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey = `${debounced}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getDatingOverview(debounced)
      .then((res) => {
        if (!active) return;
        setOverview(res);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, debounced]);

  const handleConfirmRestrict = async (reason: string) => {
    if (!toggleTarget) return;
    try {
      await adminService.performUserAction({
        targetId: toggleTarget.userId,
        action: "restrict",
        reason,
        restrictions: { dating: !toggleTarget.currentlyRestricted },
      });
      toast({
        title: toggleTarget.currentlyRestricted
          ? `Restored dating access for @${toggleTarget.username}`
          : `Disabled dating access for @${toggleTarget.username}`,
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Permission error.",
      });
      throw error;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <Badge variant="violet">18+ Safety &amp; Oversight</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          Dating &amp; Match Operations
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Aggregate dating metrics and abuse enforcement. One-sided secret admirers, private likes, and romantic DMs are strictly hidden.
        </p>

        <div className="mt-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search opted-in dating profiles..."
            startIcon={<Search className="h-4 w-4" />}
            className="border-white/10 bg-[#090a10] text-slate-100"
          />
        </div>
      </div>

      {loading && !overview ? (
        <Skeleton className="h-56 rounded-2xl bg-[#10111a]" />
      ) : overview ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Active 18+", val: overview.metrics.activeDatingProfiles },
              { label: "Paused", val: overview.metrics.pausedDatingProfiles },
              { label: "Restricted", val: overview.metrics.restrictedDatingProfiles },
              { label: "Likes / Super", val: overview.metrics.totalLikesAndSuperLikes },
              { label: "Active Matches", val: overview.metrics.activeMutualMatches },
              { label: "Profile Reports", val: overview.metrics.datingProfileReports },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4"
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  {m.label}
                </p>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {m.val}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            {overview.profiles.map((p) => (
              <div
                key={p.userId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/20 bg-[#10111a] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/users/${p.userId}`}
                      className="text-sm font-semibold text-white hover:underline"
                    >
                      {p.displayName} (@{p.username})
                    </Link>
                    <Badge variant="default">
                      <Heart className="mr-1 h-3 w-3 text-rose-400" />
                      {p.discoveryMode}
                    </Badge>
                    {p.datingRestricted ? (
                      <Badge variant="romantic">Dating Restricted</Badge>
                    ) : null}
                    {p.isPaused ? <Badge variant="default">Paused</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    18+ Confirmed: {p.ageConfirmed18Plus ? "Yes" : "No"} • Profile Reports:{" "}
                    {p.reportsCount} • Account: {p.accountStatus}
                  </p>
                </div>

                {can("users.restrict") ? (
                  <Button
                    variant={p.datingRestricted ? "primary" : "destructive"}
                    size="sm"
                    onClick={() =>
                      setToggleTarget({
                        userId: p.userId,
                        username: p.username,
                        currentlyRestricted: p.datingRestricted,
                      })
                    }
                  >
                    {p.datingRestricted ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Re-enable Dating
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" />
                        Restrict Dating
                      </>
                    )}
                  </Button>
                ) : (
                  <Badge variant="default">
                    <Lock className="mr-1 h-3 w-3" /> Read Only
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </>
      ) : null}

      <AdminReasonModal
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => {
          if (!open) setToggleTarget(null);
        }}
        title={
          toggleTarget?.currentlyRestricted
            ? "Restore 18+ Dating Eligibility"
            : "Disable 18+ Dating Discovery"
        }
        description="Updates private_profiles.dating_restricted immediately and writes an audit record."
        confirmLabel="Apply"
        confirmVariant={
          toggleTarget?.currentlyRestricted ? "primary" : "destructive"
        }
        onConfirm={handleConfirmRestrict}
      />
    </div>
  );
}

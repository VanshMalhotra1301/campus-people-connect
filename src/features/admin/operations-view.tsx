"use client";

import * as React from "react";
import {
  Activity,
  CheckCircle2,
  Database,
  Play,
  RefreshCw,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminOperationsOverview } from "@/types";

export function OperationsView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [severity, setSeverity] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [ops, setOps] = React.useState<AdminOperationsOverview | null>(null);
  const [runningMaintenance, setRunningMaintenance] = React.useState(false);

  const currentKey = `${severity}:${status}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getOperationsStatus(severity, status)
      .then((res) => {
        if (!active) return;
        setOps(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Could not read operations health",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, severity, status, toast]);

  const handleMaintenance = async () => {
    setRunningMaintenance(true);
    try {
      const res = await adminService.runExpiredMaintenance();
      toast({
        title: "Maintenance sweep finished",
        description: `Expired stories cleaned: ${res.storiesCleaned}, expired suspensions lifted: ${res.suspensionsLifted}.`,
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Maintenance sweep failed",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setRunningMaintenance(false);
    }
  };

  const handleResolveError = async (
    errorId: string,
    nextStatus: "acknowledged" | "resolved",
  ) => {
    try {
      await adminService.resolveErrorEvent(errorId, nextStatus);
      toast({ title: `Error marked ${nextStatus}`, tone: "success" });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Could not update error event",
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Database &amp; Application Operations
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Application-level connectivity checks, scheduled expiry cleanup queues, and recorded application error logs. Host CPU/RAM metrics remain in the Supabase Dashboard.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          {can("settings.manage") || can("operations.view") ? (
            <Button
              variant="primary"
              size="sm"
              disabled={runningMaintenance}
              onClick={handleMaintenance}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {runningMaintenance ? "Running..." : "Run Expiry Maintenance"}
            </Button>
          ) : null}
        </div>
      </div>

      {loading || !ops ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>PostgreSQL Connectivity</span>
                <Database className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-lg font-bold capitalize text-emerald-300">
                {ops.databaseConnectivity}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Checked {formatRelativeLabel(ops.checkedAt)}
              </p>
            </div>

            <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4">
              <p className="text-xs text-slate-400">
                Expired Stories Pending Cleanup
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-100">
                {ops.expiredStoriesPendingCleanup}
              </p>
            </div>

            <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4">
              <p className="text-xs text-slate-400">
                Expired Suspensions Ready to Lift
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-100">
                {ops.expiredSuspensionsPendingLift}
              </p>
            </div>

            <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4">
              <p className="text-xs text-slate-400">Open App Errors</p>
              <p className="mt-2 font-display text-2xl font-bold text-rose-300">
                {ops.openErrorsCount}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-sm font-bold text-slate-100">
                Application Error Log Events ({ops.errors.length})
              </h2>
              <div className="flex gap-2">
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  aria-label="Filter severity"
                  className="h-9 rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-200"
                >
                  <option value="all">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="error">Error</option>
                  <option value="warning">Warning</option>
                  <option value="info">Info</option>
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label="Filter error status"
                  className="h-9 rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-200"
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            {ops.errors.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={Activity}
                  title="Zero matching application error events"
                  description="Application error logs captured via backend or route handlers appear here."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {ops.errors.map((err) => (
                  <div
                    key={err.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-violet-500/15 bg-[#08090f] p-3.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            err.severity === "critical" ||
                            err.severity === "error"
                              ? "coral"
                              : "violet"
                          }
                        >
                          {err.severity}
                        </Badge>
                        <Badge variant="default">{err.source}</Badge>
                        <Badge
                          variant={
                            err.status === "resolved" ? "success" : "default"
                          }
                        >
                          {err.status}
                        </Badge>
                        <span className="text-[11px] text-slate-500">
                          {formatRelativeLabel(err.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-200">{err.message}</p>
                    </div>
                    {err.status !== "resolved" && can("operations.view") ? (
                      <div className="flex gap-2">
                        {err.status === "open" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              handleResolveError(err.id, "acknowledged")
                            }
                          >
                            Acknowledge
                          </Button>
                        ) : null}
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleResolveError(err.id, "resolved")}
                        >
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Resolve
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

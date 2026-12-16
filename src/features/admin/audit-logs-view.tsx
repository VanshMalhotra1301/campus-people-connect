"use client";

import * as React from "react";
import { Lock, ScrollText, Search } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminAuditLogOverview } from "@/types";

export function AuditLogsView() {
  const { toast } = useToast();

  const [tab, setTab] = React.useState<"audit" | "investigations">("audit");
  const [actionFilter, setActionFilter] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [data, setData] = React.useState<AdminAuditLogOverview | null>(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey = `${actionFilter}:${debounced}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listAuditLogs(actionFilter, debounced, 80)
      .then((res) => {
        if (!active) return;
        setData(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Could not load audit trail",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [actionFilter, currentKey, debounced, toast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Immutable Security &amp; Audit Logs
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Append-only log enforced by PostgreSQL triggers (`prevent_audit_log_mutation`). Rows cannot be edited or deleted.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl border border-violet-500/20 bg-[#10111a] p-1">
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition",
              tab === "audit"
                ? "bg-violet-500/25 text-violet-100"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            Platform Audit Trail
          </button>
          <button
            type="button"
            onClick={() => setTab("investigations")}
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition",
              tab === "investigations"
                ? "bg-violet-500/25 text-violet-100"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            Confession Investigations
          </button>
        </div>
      </div>

      {tab === "audit" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by reason, action key, target UUID..."
              className="border-violet-500/20 bg-[#08090f] pl-9 text-xs text-slate-100"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter action key"
            className="h-10 rounded-xl border border-violet-500/20 bg-[#08090f] px-3 text-xs text-slate-200"
          >
            <option value="all">All Actions</option>
            <option value="user.warn">user.warn</option>
            <option value="user.suspend">user.suspend</option>
            <option value="user.ban">user.ban</option>
            <option value="user.restore">user.restore</option>
            <option value="report.resolve">report.resolve</option>
            <option value="confession.investigate_author">
              confession.investigate_author
            </option>
            <option value="rbac.assign_role">rbac.assign_role</option>
            <option value="setting.update">setting.update</option>
            <option value="feature_flag.toggle">feature_flag.toggle</option>
          </select>
        </div>
      ) : null}

      {loading || !data ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : tab === "audit" ? (
        data.auditLogs.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No audit events match filter"
            description="Adjust search terms or trigger an administrative workflow."
          />
        ) : (
          <div className="space-y-2.5">
            {data.auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="violet">{log.action}</Badge>
                    <Badge variant="default">{log.targetType}</Badge>
                    {log.targetId ? (
                      <span className="font-mono text-[11px] text-slate-500">
                        target:{log.targetId.slice(0, 8)}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    @{log.actorUsername ?? "system"} ·{" "}
                    {formatRelativeLabel(log.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-slate-200">{log.reason}</p>
                {log.afterState || log.beforeState ? (
                  <pre className="mt-2 max-h-32 overflow-auto rounded-xl border border-violet-500/15 bg-[#08090f] p-2.5 font-mono text-[11px] text-slate-400">
                    {JSON.stringify(
                      { before: log.beforeState, after: log.afterState },
                      null,
                      2,
                    )}
                  </pre>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : data.confessionAccessLogs.length === 0 ? (
        <EmptyState
          icon={Lock}
          title="No confession investigations logged"
          description="Elevated authorship lookups always generate an immutable record here."
        />
      ) : (
        <div className="space-y-2.5">
          {data.confessionAccessLogs.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl border border-rose-500/25 bg-[#10111a] p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="coral">Restricted Authorship Access</Badge>
                  <Badge variant="default">Case: {entry.caseId}</Badge>
                </div>
                <span className="text-[11px] text-slate-400">
                  by @{entry.adminUsername ?? "super_admin"} ·{" "}
                  {formatRelativeLabel(entry.createdAt)}
                </span>
              </div>
              <p className="mt-2 text-slate-200">{entry.reason}</p>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                target:{" "}
                {entry.confessionId
                  ? `confession:${entry.confessionId}`
                  : `comment:${entry.commentId}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

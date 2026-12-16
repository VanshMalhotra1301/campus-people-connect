"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Scale, ShieldAlert, XCircle } from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminAppealCase } from "@/types";

export function AppealsView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [status, setStatus] = React.useState("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [appeals, setAppeals] = React.useState<AdminAppealCase[]>([]);
  const [decisionModal, setDecisionModal] = React.useState<{
    appeal: AdminAppealCase;
    decision: "approved" | "rejected" | "escalated";
  } | null>(null);

  const currentKey = `${status}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listAppeals(status)
      .then((list) => {
        if (!active) return;
        setAppeals(list);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, status]);

  const handleConfirmDecision = async (reason: string) => {
    if (!decisionModal) return;
    try {
      await adminService.resolveAppeal({
        appealId: decisionModal.appeal.id,
        decision: decisionModal.decision,
        reason,
      });
      toast({
        title: `Appeal ${decisionModal.decision}`,
        description: "Decision recorded and user notified safely.",
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast({
        title: "Appeal decision rejected",
        description: error instanceof Error ? error.message : "Permission error.",
      });
      throw error;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <Badge variant="violet">Moderation Governance</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          Appeals Review
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Review user moderation appeals against suspensions, bans, and restrictions. Original moderators cannot silently resolve their own action.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {["all", "pending", "escalated", "approved", "rejected"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium capitalize",
                status === s
                  ? "border-violet-500/50 bg-violet-600/25 text-violet-200"
                  : "border-white/10 bg-[#090a10] text-slate-400 hover:text-white",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-44 rounded-2xl bg-[#10111a]" />
      ) : appeals.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No moderation appeals in this queue"
          description="User-submitted appeals for eligible restrictions appear here."
        />
      ) : (
        <div className="space-y-3">
          {appeals.map((ap) => (
            <div
              key={ap.id}
              className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/users/${ap.userId}`}
                    className="font-semibold text-white hover:underline"
                  >
                    {ap.displayName} (@{ap.username})
                  </Link>
                  <Badge variant="violet">{ap.originalDecision}</Badge>
                  <Badge
                    variant={
                      ap.status === "approved"
                        ? "success"
                        : ap.status === "rejected"
                          ? "romantic"
                          : "coral"
                    }
                  >
                    {ap.status}
                  </Badge>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatRelativeLabel(ap.createdAt)}
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#090a10] p-3 text-xs">
                  <p className="text-[11px] font-semibold text-slate-400">
                    Original Decision (by @{ap.originalActorUsername ?? "admin"})
                  </p>
                  <p className="mt-1 text-slate-300">
                    {ap.originalReason ?? "No prior reason logged"}
                  </p>
                </div>
                <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 text-xs">
                  <p className="text-[11px] font-semibold text-violet-300">
                    User Appeal Justification
                  </p>
                  <p className="mt-1 text-slate-200">{ap.userJustification}</p>
                </div>
              </div>

              {ap.decisionReason ? (
                <p className="mt-2.5 text-xs text-emerald-300">
                  Outcome by @{ap.reviewedByUsername ?? "admin"}: {ap.decisionReason}
                </p>
              ) : null}

              {can("appeals.resolve") &&
              ap.status !== "approved" &&
              ap.status !== "rejected" ? (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      setDecisionModal({ appeal: ap, decision: "approved" })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Restore Privileges
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setDecisionModal({ appeal: ap, decision: "escalated" })
                    }
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                    Escalate
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      setDecisionModal({ appeal: ap, decision: "rejected" })
                    }
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject Appeal
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <AdminReasonModal
        open={Boolean(decisionModal)}
        onOpenChange={(open) => {
          if (!open) setDecisionModal(null);
        }}
        title={`Resolve Appeal: ${decisionModal?.decision ?? ""}`}
        description="Document appeal outcome rationale. Approving automatically lifts active restrictions on the account."
        confirmLabel="Confirm Outcome"
        confirmVariant={
          decisionModal?.decision === "approved" ? "primary" : "destructive"
        }
        minLength={5}
        onConfirm={handleConfirmDecision}
      />
    </div>
  );
}

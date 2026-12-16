"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, FileLock, Search, XCircle } from "lucide-react";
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
import type { PrivacyRequestItem } from "@/types";

export function PrivacyComplianceView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [status, setStatus] = React.useState("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [requests, setRequests] = React.useState<PrivacyRequestItem[]>([]);
  const [pendingAction, setPendingAction] = React.useState<{
    item: PrivacyRequestItem;
    nextStatus: "in_review" | "completed" | "rejected";
  } | null>(null);

  const currentKey = `${status}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listPrivacyRequests(status)
      .then((res) => {
        if (!active) return;
        setRequests(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Failed to load privacy requests",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, status, toast]);

  const handleConfirm = async (notes: string) => {
    if (!pendingAction) return;
    await adminService.resolvePrivacyRequest(
      pendingAction.item.id,
      pendingAction.nextStatus,
      notes,
    );
    toast({
      title: `Privacy request marked ${pendingAction.nextStatus}`,
      tone: "success",
    });
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-50">
          Privacy &amp; Compliance Queue
        </h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Process member account deletion requests, personal data export requests, privacy complaints, and corrections.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-violet-500/20 bg-[#10111a] p-2">
        {(["all", "pending", "in_review", "completed", "rejected"] as const).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatus(tab)}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition",
                status === tab
                  ? "bg-violet-500/25 text-violet-100"
                  : "text-slate-400 hover:bg-violet-500/10 hover:text-slate-200",
              )}
            >
              {tab.replace(/_/g, " ")}
            </button>
          ),
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={FileLock}
          title="No privacy requests in this queue"
          description="Submitted GDPR/account deletion/data export requests appear here for fulfillment."
        />
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="violet">
                      {req.requestType.replace(/_/g, " ")}
                    </Badge>
                    <Badge
                      variant={
                        req.status === "completed"
                          ? "success"
                          : req.status === "rejected"
                            ? "coral"
                            : "default"
                      }
                    >
                      {req.status.replace(/_/g, " ")}
                    </Badge>
                    <Link
                      href={`/admin/users/${req.requesterId}`}
                      className="font-semibold text-violet-300 hover:underline"
                    >
                      {req.requesterDisplayName} (@{req.requesterUsername})
                    </Link>
                    <span className="text-slate-500">
                      submitted {formatRelativeLabel(req.createdAt)}
                    </span>
                  </div>
                  {req.details ? (
                    <p className="rounded-xl border border-violet-500/15 bg-[#08090f] p-3 text-slate-300">
                      {req.details}
                    </p>
                  ) : null}
                  {req.resolutionNotes ? (
                    <p className="text-[11px] text-slate-400">
                      Resolution notes: {req.resolutionNotes}
                    </p>
                  ) : null}
                </div>

                {can("privacy_requests.manage") ? (
                  <div className="flex flex-wrap gap-2">
                    {req.status === "pending" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            item: req,
                            nextStatus: "in_review",
                          })
                        }
                      >
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark In Review
                      </Button>
                    ) : null}
                    {req.status !== "completed" ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            item: req,
                            nextStatus: "completed",
                          })
                        }
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Mark Completed
                      </Button>
                    ) : null}
                    {req.status !== "rejected" ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            item: req,
                            nextStatus: "rejected",
                          })
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminReasonModal
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={`Update Privacy Request (${pendingAction?.nextStatus.replace(/_/g, " ") ?? ""})`}
        description="Document handling steps and verification notes before resolving this compliance ticket."
        confirmLabel="Save Resolution"
        confirmVariant={
          pendingAction?.nextStatus === "rejected" ? "destructive" : "primary"
        }
        onConfirm={handleConfirm}
      />
    </div>
  );
}

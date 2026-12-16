"use client";

import * as React from "react";
import Link from "next/link";
import {
  Ban,
  Check,
  Eye,
  Lock,
  MessageSquareWarning,
  ShieldAlert,
  Trash2,
} from "lucide-react";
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
import type {
  AdminMessageContextExcerpt,
  AdminMessageReportItem,
} from "@/types";

export function MessagingSafetyView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [status, setStatus] = React.useState("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [reports, setReports] = React.useState<AdminMessageReportItem[]>([]);

  const [pendingAction, setPendingAction] = React.useState<{
    report: AdminMessageReportItem;
    action:
      | "resolve"
      | "dismiss"
      | "escalate"
      | "remove_message"
      | "restrict_sender_messaging"
      | "inspect_context";
  } | null>(null);
  const [contextExcerpt, setContextExcerpt] =
    React.useState<AdminMessageContextExcerpt | null>(null);

  const currentKey = `${status}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listMessageReports(status)
      .then((list) => {
        if (!active) return;
        setReports(list);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, status]);

  const handleConfirm = async (reason: string) => {
    if (!pendingAction) return;
    try {
      if (pendingAction.action === "inspect_context") {
        const ctx = await adminService.inspectReportedMessageContext(
          pendingAction.report.id,
          reason,
        );
        setContextExcerpt(ctx);
        toast({
          title: "Conversation window accessed & logged",
          description: "Entry recorded in message_evidence_access_logs.",
          tone: "romance",
        });
      } else {
        await adminService.moderateMessageReport({
          reportId: pendingAction.report.id,
          action: pendingAction.action,
          reason,
        });
        toast({
          title: `Message report updated (${pendingAction.action})`,
          tone: "success",
        });
        setRefreshTick((t) => t + 1);
      }
    } catch (error) {
      toast({
        title: "Action denied",
        description: error instanceof Error ? error.message : "Permission error.",
      });
      throw error;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="violet">Privacy-First Evidence Console</Badge>
          <Badge variant="default">
            <Lock className="mr-1 h-3 w-3" /> Private Inboxes Hidden
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          Messaging Safety Console
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Review ONLY user-reported message evidence snapshots. General private conversations remain inaccessible.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {["all", "pending", "escalated", "resolved", "dismissed"].map((s) => (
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

      {contextExcerpt ? (
        <div className="rounded-2xl border border-rose-500/35 bg-[#11121c] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-rose-300">
              Audited Reported Context Window (±15 minutes)
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setContextExcerpt(null)}
            >
              Close Excerpt
            </Button>
          </div>
          {contextExcerpt.messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs",
                m.isReportedTarget
                  ? "border-rose-500/40 bg-rose-500/15 text-white"
                  : "border-white/10 bg-[#090a10] text-slate-300",
              )}
            >
              <span className="font-semibold text-violet-300">
                @{m.senderUsername}:{" "}
              </span>
              {m.content}
            </div>
          ))}
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-44 rounded-2xl bg-[#10111a]" />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No reported message incidents"
          description="Submitted DM abuse reports and snapshots appear here for safety triage."
        />
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="romantic">{rep.reason}</Badge>
                  <Badge variant="default">{rep.caseStatus}</Badge>
                  <span>Reporter: @{rep.reporterUsername ?? "user"}</span>
                  {rep.senderId ? (
                    <Link
                      href={`/admin/users/${rep.senderId}`}
                      className="text-violet-300 hover:underline"
                    >
                      Sender: @{rep.senderUsername ?? "user"}
                    </Link>
                  ) : null}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatRelativeLabel(rep.createdAt)}
                </span>
              </div>

              <div className="mt-3 rounded-xl border border-rose-500/25 bg-[#090a10] p-3 text-xs">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                  Reported Evidence Snapshot
                </p>
                <p className="mt-1 text-slate-200">
                  {rep.evidenceSnapshot?.contentExcerpt ||
                    "(Sticker or empty message snapshot)"}
                </p>
              </div>

              {rep.description ? (
                <p className="mt-2 text-xs text-slate-400">
                  Reporter note: {rep.description}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                {can("messaging.investigate_context") ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setPendingAction({ report: rep, action: "inspect_context" })
                    }
                  >
                    <Eye className="h-3.5 w-3.5 text-amber-400" />
                    Inspect Context (Audited)
                  </Button>
                ) : null}

                {can("reports.resolve") && rep.caseStatus !== "resolved" ? (
                  <>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        setPendingAction({ report: rep, action: "remove_message" })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Message
                    </Button>
                    {can("users.restrict") ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() =>
                          setPendingAction({
                            report: rep,
                            action: "restrict_sender_messaging",
                          })
                        }
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Restrict Sender Chat
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setPendingAction({ report: rep, action: "escalate" })
                      }
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Escalate
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setPendingAction({ report: rep, action: "resolve" })
                      }
                    >
                      <Check className="h-3.5 w-3.5" />
                      Resolve
                    </Button>
                  </>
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
        title={`Messaging Safety: ${pendingAction?.action.replace(/_/g, " ") ?? ""}`}
        description={
          pendingAction?.action === "inspect_context"
            ? "Elevated access: justify why ±15m reported thread context inspection is strictly required."
            : "Record decision reason in moderation & audit logs."
        }
        confirmLabel="Confirm"
        confirmVariant={
          pendingAction?.action === "resolve" ? "primary" : "destructive"
        }
        minLength={pendingAction?.action === "inspect_context" ? 10 : 3}
        onConfirm={handleConfirm}
      />
    </div>
  );
}

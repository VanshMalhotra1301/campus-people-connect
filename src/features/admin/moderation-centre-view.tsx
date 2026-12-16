"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  EyeOff,
  Flag,
  Lock,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type {
  AdminReportCase,
  ConfessionInvestigationResult,
} from "@/types";

const STATUS_TABS = [
  "all",
  "pending",
  "in_review",
  "escalated",
  "resolved",
  "dismissed",
] as const;

export function ModerationCentreView({
  title = "Moderation Centre",
  subtitle = "Centralized triage queue across posts, anonymous confessions, profiles, stories, circles, and events.",
}: {
  title?: string;
  subtitle?: string;
}) {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [targetTypeFilter, setTargetTypeFilter] = React.useState<string>("all");
  const [priorityFilter, setPriorityFilter] = React.useState<string>("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [reports, setReports] = React.useState<AdminReportCase[]>([]);

  // Active Moderation Decision Modal
  const [modalCase, setModalCase] = React.useState<{
    report: AdminReportCase;
    action:
      | "in_review"
      | "escalate"
      | "resolve"
      | "dismiss"
      | "remove_content"
      | "restore_content";
  } | null>(null);
  const [internalNote, setInternalNote] = React.useState("");

  // Restricted Confession Author Investigation Modal
  const [invTarget, setInvTarget] = React.useState<AdminReportCase | null>(null);
  const [invCaseId, setInvCaseId] = React.useState("");
  const [invReason, setInvReason] = React.useState("");
  const [invLoading, setInvLoading] = React.useState(false);
  const [invResult, setInvResult] =
    React.useState<ConfessionInvestigationResult | null>(null);

  const currentKey = `${statusFilter}:${targetTypeFilter}:${priorityFilter}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listReportsQueue({
        status: statusFilter,
        targetType: targetTypeFilter,
        priority: priorityFilter,
        limit: 60,
      })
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
  }, [currentKey, priorityFilter, statusFilter, targetTypeFilter]);

  const handleConfirmModeration = async (reason: string) => {
    if (!modalCase) return;
    try {
      await adminService.moderateReport({
        reportId: modalCase.report.id,
        action: modalCase.action,
        reason,
        note: internalNote.trim() || undefined,
      });
      setInternalNote("");
      toast({
        title: `Report updated (${modalCase.action})`,
        description: "Case decision and audit trail saved.",
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast({
        title: "Moderation failed",
        description: error instanceof Error ? error.message : "Permission denied.",
      });
      throw error;
    }
  };

  const handleRunInvestigation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invTarget || invLoading) return;
    setInvLoading(true);
    try {
      const targetKind =
        invTarget.targetType === "confession_comment"
          ? "confession_comment"
          : "confession";
      const res = await adminService.investigateConfessionAuthor({
        targetKind,
        targetId: invTarget.targetId,
        caseId: invCaseId,
        reason: invReason,
      });
      setInvResult(res);
      toast({
        title: "Restricted confession authorship disclosed",
        description: `Permanently logged under Case ${res.caseId}.`,
        tone: "romance",
      });
    } catch (error) {
      toast({
        title: "Investigation denied",
        description: error instanceof Error ? error.message : "Insufficient authorization.",
      });
    } finally {
      setInvLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <Badge variant="violet">Trust &amp; Safety Queue</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          {title}
        </h1>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium capitalize",
                statusFilter === s
                  ? "border-violet-500/50 bg-violet-600/25 text-violet-200"
                  : "border-white/10 bg-[#090a10] text-slate-400 hover:text-white",
              )}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <select
            value={targetTypeFilter}
            onChange={(e) => setTargetTypeFilter(e.target.value)}
            className="h-9 rounded-xl border border-white/10 bg-[#090a10] px-3 text-xs text-slate-200"
            aria-label="Filter by content type"
          >
            <option value="all">All Content Types</option>
            <option value="post">Social Posts</option>
            <option value="comment">Comments</option>
            <option value="confession">Anonymous Confessions</option>
            <option value="confession_comment">Confession Comments</option>
            <option value="story">Text Stories</option>
            <option value="circle_post">Circle Discussions</option>
            <option value="event">Events</option>
            <option value="profile">Profiles</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-xl border border-white/10 bg-[#090a10] px-3 text-xs text-slate-200"
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 rounded-2xl bg-[#10111a]" />
          <Skeleton className="h-32 rounded-2xl bg-[#10111a]" />
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No safety reports match these filters"
          description="Incoming user reports and escalated content reviews appear here."
        />
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => {
            const isConfession = rep.targetType.startsWith("confession");
            return (
              <div
                key={rep.id}
                className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="violet">{rep.targetType}</Badge>
                      <Badge
                        variant={
                          rep.priority === "urgent" || rep.priority === "high"
                            ? "romantic"
                            : "default"
                        }
                      >
                        {rep.priority} priority
                      </Badge>
                      <Badge
                        variant={
                          rep.caseStatus === "resolved"
                            ? "success"
                            : rep.caseStatus === "escalated"
                              ? "romantic"
                              : "coral"
                        }
                      >
                        {rep.caseStatus}
                      </Badge>
                      <span className="font-mono text-[11px] text-slate-500">
                        Case #{rep.id.slice(0, 8)} • {formatRelativeLabel(rep.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-white">
                      Reason: <span className="text-rose-300">{rep.reason}</span>
                      {rep.reporterUsername ? ` • Reporter: @${rep.reporterUsername}` : ""}
                      {rep.reportedUsername ? (
                        <>
                          {" • Target: "}
                          <Link
                            href={`/admin/users/${rep.reportedUserId}`}
                            className="text-violet-300 hover:underline"
                          >
                            @{rep.reportedUsername}
                          </Link>
                        </>
                      ) : isConfession ? (
                        <span className="ml-2 inline-flex items-center gap-1 text-slate-400">
                          <EyeOff className="h-3 w-3" /> Author identity redacted
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {rep.assignedToUsername ? (
                    <span className="font-mono text-[11px] text-slate-400">
                      Assigned: @{rep.assignedToUsername}
                    </span>
                  ) : null}
                </div>

                {rep.contentPreview ? (
                  <div className="mt-3 rounded-xl border border-white/10 bg-[#090a10] p-3 text-xs text-slate-300">
                    &ldquo;{rep.contentPreview}&rdquo;
                  </div>
                ) : null}

                {rep.details ? (
                  <p className="mt-2 text-xs text-slate-400">
                    <strong>Reporter details:</strong> {rep.details}
                  </p>
                ) : null}

                {rep.resolutionReason ? (
                  <p className="mt-2 text-xs text-emerald-300">
                    <strong>Decision:</strong> {rep.resolutionReason}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  {can("reports.review") && rep.caseStatus === "pending" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setModalCase({ report: rep, action: "in_review" })}
                    >
                      Take In Review
                    </Button>
                  ) : null}

                  {can("reports.resolve") &&
                  rep.targetType !== "profile" &&
                  rep.caseStatus !== "resolved" ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        setModalCase({ report: rep, action: "remove_content" })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Content
                    </Button>
                  ) : null}

                  {can("posts.restore") && rep.caseStatus === "resolved" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setModalCase({ report: rep, action: "restore_content" })
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore Content
                    </Button>
                  ) : null}

                  {can("reports.resolve") && rep.caseStatus !== "escalated" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setModalCase({ report: rep, action: "escalate" })}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                      Escalate
                    </Button>
                  ) : null}

                  {can("reports.resolve") &&
                  rep.caseStatus !== "resolved" &&
                  rep.caseStatus !== "dismissed" ? (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setModalCase({ report: rep, action: "resolve" })}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setModalCase({ report: rep, action: "dismiss" })}
                      >
                        Dismiss
                      </Button>
                    </>
                  ) : null}

                  {isConfession && can("confessions.investigate_author") ? (
                    <Button
                      variant="romantic"
                      size="sm"
                      onClick={() => {
                        setInvTarget(rep);
                        setInvCaseId("");
                        setInvReason("");
                        setInvResult(null);
                      }}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Restricted Author Investigation
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decision Reason Modal */}
      <AdminReasonModal
        open={Boolean(modalCase)}
        onOpenChange={(open) => {
          if (!open) setModalCase(null);
        }}
        title={`Moderation Decision: ${modalCase?.action.replace("_", " ") ?? ""}`}
        description="Every moderation action records your Admin ID, decision rationale, and audit log."
        confirmLabel="Commit Decision"
        confirmVariant={
          modalCase?.action === "remove_content" ? "destructive" : "primary"
        }
        onConfirm={handleConfirmModeration}
      >
        <div className="space-y-1.5">
          <Label htmlFor="mod-note" className="text-xs text-slate-300">
            Internal Moderator Note (Optional)
          </Label>
          <Textarea
            id="mod-note"
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            placeholder="Notes visible only to moderation staff..."
            rows={2}
            className="border-white/15 bg-[#090a10] text-xs text-slate-100"
          />
        </div>
      </AdminReasonModal>

      {/* Restricted Anonymous Confession Investigation Modal */}
      <Dialog
        open={Boolean(invTarget)}
        onOpenChange={(open) => {
          if (!open) setInvTarget(null);
        }}
      >
        <DialogContent className="border-rose-500/40 bg-[#11121c] text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Restricted Anonymous Authorship Investigation
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              WARNING: Accessing anonymous confession authorship is restricted strictly to designated senior safety roles. This access permanently logs your Admin UUID, Case ID, Timestamp, and Justification.
            </DialogDescription>
          </DialogHeader>

          {invResult ? (
            <div className="space-y-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs">
              <p className="font-semibold text-white">
                Case {invResult.caseId} — Audit Record Created
              </p>
              {invResult.found ? (
                <div className="space-y-1 text-slate-200">
                  <p>Author: {invResult.displayName} (@{invResult.username})</p>
                  <p className="font-mono text-[11px]">UUID: {invResult.authorUserId}</p>
                  {invResult.authorUserId ? (
                    <Button variant="secondary" size="sm" className="mt-2" asChild>
                      <Link href={`/admin/users/${invResult.authorUserId}`}>
                        Open Author Account
                      </Link>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <p>Authorship record no longer linked.</p>
              )}
            </div>
          ) : (
            <form onSubmit={handleRunInvestigation} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="inv-case">Safety Case ID (Required)</Label>
                <Input
                  id="inv-case"
                  value={invCaseId}
                  onChange={(e) => setInvCaseId(e.target.value)}
                  placeholder="e.g., TRUST-2026-041"
                  className="border-white/15 bg-[#090a10] text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-reason">
                  Detailed Justification (Min 10 characters, Required)
                </Label>
                <Textarea
                  id="inv-reason"
                  value={invReason}
                  onChange={(e) => setInvReason(e.target.value)}
                  placeholder="Document credible threat, doxxing, or severe safety rationale..."
                  rows={3}
                  className="border-white/15 bg-[#090a10] text-slate-100"
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setInvTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  isLoading={invLoading}
                  disabled={
                    invCaseId.trim().length < 3 || invReason.trim().length < 10
                  }
                >
                  Log &amp; Disclose Author Identity
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

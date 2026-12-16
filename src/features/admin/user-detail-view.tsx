"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertOctagon,
  ArrowLeft,
  Ban,
  CheckCircle2,
  KeyRound,
  Lock,
  MessageSquarePlus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getInitials } from "@/lib/utilities/formatters";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminUserDetail } from "@/types";

export function UserDetailView({ userId }: { userId: string }) {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<AdminUserDetail | null>(null);

  const [pendingAction, setPendingAction] = React.useState<
    | null
    | "warning"
    | "suspend"
    | "lift_suspension"
    | "ban"
    | "restore"
    | "restrict"
    | "force_reauth"
    | "request_deletion"
  >(null);
  const [suspendDays, setSuspendDays] = React.useState(7);
  const [restrState, setRestrState] = React.useState({
    posting: false,
    commenting: false,
    messaging: false,
    dating: false,
  });
  const [noteInput, setNoteInput] = React.useState("");
  const [noteBusy, setNoteBusy] = React.useState(false);

  const currentKey = `${userId}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getUserDetail(userId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setRestrState(res.account.restrictions);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, userId]);

  const handleActionConfirm = async (reason: string) => {
    if (!pendingAction) return;
    try {
      await adminService.performUserAction({
        targetId: userId,
        action: pendingAction,
        reason,
        suspendDays,
        restrictions: pendingAction === "restrict" ? restrState : undefined,
      });
      toast({
        title: `Action "${pendingAction}" applied`,
        description: "Recorded in restrictions history and immutable audit logs.",
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast({
        title: "Enforcement failed",
        description: error instanceof Error ? error.message : "Permission denied.",
      });
      throw error;
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim() || noteBusy) return;
    setNoteBusy(true);
    try {
      await adminService.addUserNote(userId, noteInput);
      setNoteInput("");
      toast({ title: "Internal admin note saved" });
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast({
        title: "Could not save note",
        description: error instanceof Error ? error.message : "Try again.",
      });
    } finally {
      setNoteBusy(false);
    }
  };

  if (loading && !detail) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-3xl bg-[#10111a]" />
        <Skeleton className="h-64 rounded-3xl bg-[#10111a]" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="rounded-3xl border border-rose-500/25 bg-[#10111a] p-6 text-sm text-slate-300">
        Account details unavailable or not found.
      </div>
    );
  }

  const { account, socialSummary, datingSummary } = detail;

  return (
    <div className="space-y-5">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to User Directory
      </Link>

      {/* Account Overview Hero */}
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar
              src={account.avatarPath ?? undefined}
              alt={account.displayName}
              initials={getInitials(account.displayName)}
              size="xl"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white">
                  {account.displayName}
                </h1>
                <Badge
                  variant={
                    account.accountStatus === "active"
                      ? "success"
                      : account.accountStatus === "banned"
                        ? "romantic"
                        : "coral"
                  }
                >
                  {account.accountStatus}
                </Badge>
                {account.adminRole ? (
                  <Badge variant="violet">{account.adminRole}</Badge>
                ) : null}
              </div>
              <p className="mt-1 font-mono text-xs text-slate-400">
                @{account.username} • ID: {account.userId}
              </p>
              {account.email ? (
                <p className="mt-0.5 font-mono text-xs text-violet-300">
                  Authorized Email: {account.email}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-slate-500">
                Joined {formatRelativeLabel(account.createdAt)} • 18+ Confirmed:{" "}
                {account.ageConfirmed18Plus ? "Yes" : "No"} • Visibility:{" "}
                {account.profileVisibility}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {can("users.warn") ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction("warning")}
              >
                <AlertOctagon className="h-3.5 w-3.5 text-amber-400" />
                Warn
              </Button>
            ) : null}
            {can("users.restrict") ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction("restrict")}
              >
                <Lock className="h-3.5 w-3.5 text-violet-400" />
                Restrict Privileges
              </Button>
            ) : null}
            {can("users.suspend") && account.accountStatus === "active" ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setPendingAction("suspend")}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Suspend
              </Button>
            ) : null}
            {can("users.restore") && account.accountStatus !== "active" ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setPendingAction("restore")}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Restore Account
              </Button>
            ) : null}
            {can("users.ban") && account.accountStatus !== "banned" ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setPendingAction("ban")}
              >
                <Ban className="h-3.5 w-3.5" />
                Ban Account
              </Button>
            ) : null}
            {can("users.restrict") ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction("force_reauth")}
              >
                <KeyRound className="h-3.5 w-3.5" />
                Force Reauth
              </Button>
            ) : null}
            {can("users.delete_request") &&
            account.accountStatus !== "deletion_requested" ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction("request_deletion")}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                Deletion Workflow
              </Button>
            ) : null}
          </div>
        </div>

        {account.suspensionReason || account.banReason ? (
          <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <strong>Active Enforcement Notice:</strong>{" "}
            {account.banReason ?? account.suspensionReason}
            {account.suspendedUntil
              ? ` (Expires: ${new Date(account.suspendedUntil).toLocaleString()})`
              : ""}
          </div>
        ) : null}
      </div>

      {/* Metrics & Privilege Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 text-xs">
          <h2 className="font-display text-sm font-semibold text-white">
            Social &amp; Community Summary
          </h2>
          <dl className="mt-3 space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <dt className="text-slate-500">Followers / Following</dt>
              <dd>{socialSummary.followersCount} / {socialSummary.followingCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Posts / Comments</dt>
              <dd>{socialSummary.postsCount} / {socialSummary.commentsCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Stories Created</dt>
              <dd>{socialSummary.storiesCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Circles / Event RSVPs</dt>
              <dd>{socialSummary.circlesCount} / {socialSummary.eventsRsvpCount}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 text-xs">
          <h2 className="font-display text-sm font-semibold text-white">
            Dating Activity Summary (Non-Secret)
          </h2>
          <dl className="mt-3 space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <dt className="text-slate-500">Dating Mode</dt>
              <dd>{datingSummary.datingEnabled ? "Enabled (18+)" : "Disabled"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Discovery Mode</dt>
              <dd className="capitalize">{datingSummary.discoveryMode}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Active Mutual Matches</dt>
              <dd>{datingSummary.matchesCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Total Swipes Cast</dt>
              <dd>{datingSummary.swipesGivenCount}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4 text-xs">
          <h2 className="font-display text-sm font-semibold text-white">
            Active Restrictions
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                { k: "posting", label: "Posting" },
                { k: "commenting", label: "Commenting" },
                { k: "messaging", label: "Messaging" },
                { k: "dating", label: "Dating 18+" },
              ] as const
            ).map((item) => (
              <Badge
                key={item.k}
                variant={account.restrictions[item.k] ? "romantic" : "default"}
              >
                {item.label}: {account.restrictions[item.k] ? "Restricted" : "Allowed"}
              </Badge>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Secret admirers and private message contents remain inaccessible from user inspection.
          </p>
        </div>
      </div>

      {/* Restriction History + Report History + Internal Admin Notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
          <h2 className="font-display text-sm font-semibold text-white">
            Moderation &amp; Restriction History ({detail.restrictionsHistory.length})
          </h2>
          {detail.restrictionsHistory.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Clean safety record — no warnings or restrictions.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {detail.restrictionsHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#090a10] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="violet">{item.actionType}</Badge>
                    <span className="font-mono text-[10px] text-slate-500">
                      by @{item.issuedByUsername ?? "admin"} •{" "}
                      {formatRelativeLabel(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-slate-300">{item.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
            <MessageSquarePlus className="h-4 w-4 text-violet-400" />
            Internal Administrative Notes ({detail.notes.length})
          </h2>
          {can("users.notes") ? (
            <form onSubmit={handleAddNote} className="mt-3 flex gap-2">
              <Textarea
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Record non-public administrative context..."
                rows={2}
                className="border-white/10 bg-[#090a10] text-xs text-slate-100"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={noteBusy}
                disabled={!noteInput.trim()}
              >
                Save Note
              </Button>
            </form>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              Your role cannot view or append internal user notes.
            </p>
          )}

          <div className="mt-3 space-y-2">
            {detail.notes.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-white/10 bg-[#090a10] p-3 text-xs"
              >
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>@{n.authorUsername ?? "admin"}</span>
                  <span>{formatRelativeLabel(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-slate-300">{n.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Confirmation + Mandatory Reason Dialog */}
      <AdminReasonModal
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={`Confirm User Action: ${pendingAction ?? ""}`}
        description={`Applying this enforcement decision updates @${account.username}'s permissions immediately and writes to admin_audit_logs.`}
        confirmLabel="Apply Enforcement"
        confirmVariant={
          pendingAction === "restore" || pendingAction === "lift_suspension"
            ? "primary"
            : "destructive"
        }
        onConfirm={handleActionConfirm}
      >
        {pendingAction === "suspend" ? (
          <div className="space-y-1.5">
            <Label htmlFor="susp-days" className="text-xs text-slate-300">
              Temporary Suspension Duration (Days)
            </Label>
            <Input
              id="susp-days"
              type="number"
              min={1}
              max={365}
              value={suspendDays}
              onChange={(e) =>
                setSuspendDays(Math.max(1, Number(e.target.value) || 7))
              }
              className="border-white/15 bg-[#090a10] text-slate-100"
            />
          </div>
        ) : null}

        {pendingAction === "restrict" ? (
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/10 bg-[#090a10] p-3">
            {(
              [
                { k: "posting", label: "Restrict Posting" },
                { k: "commenting", label: "Restrict Comments" },
                { k: "messaging", label: "Restrict Messaging" },
                { k: "dating", label: "Disable Dating 18+" },
              ] as const
            ).map((opt) => (
              <div key={opt.k} className="flex items-center justify-between gap-2 text-xs">
                <span>{opt.label}</span>
                <Switch
                  checked={restrState[opt.k]}
                  onCheckedChange={(checked) =>
                    setRestrState((prev) => ({ ...prev, [opt.k]: checked }))
                  }
                />
              </div>
            ))}
          </div>
        ) : null}
      </AdminReasonModal>
    </div>
  );
}

"use client";

import * as React from "react";
import { Ban, MailPlus, ShieldCheck, UserCheck, UserPlus } from "lucide-react";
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
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminRbacOverview, AdminRoleKey } from "@/types";

export function AdministratorsView() {
  const { session: adminSession, can } = useAdminSession();
  const { toast } = useToast();

  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [data, setData] = React.useState<AdminRbacOverview | null>(null);

  // Assign / Update modal
  const [assignModalOpen, setAssignModalOpen] = React.useState(false);
  const [targetUserId, setTargetUserId] = React.useState("");
  const [roleKey, setRoleKey] = React.useState<AdminRoleKey>("moderator");
  const [assignReason, setAssignReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // Invite modal
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<AdminRoleKey>("moderator");
  const [inviteReason, setInviteReason] = React.useState("");

  // Suspend / Revoke modal
  const [statusModal, setStatusModal] = React.useState<{
    userId: string;
    username: string;
    roleKey: AdminRoleKey;
    nextStatus: "active" | "suspended" | "revoked";
  } | null>(null);

  const currentKey = `${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getRbacOverview()
      .then((res) => {
        if (!active) return;
        setData(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Failed to load administrators",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, toast]);

  const handleAssignSubmit = async () => {
    setSubmitting(true);
    try {
      await adminService.assignOrUpdateRole({
        targetUserId: targetUserId.trim(),
        roleKey,
        status: "active",
        reason: assignReason,
      });
      toast({
        title: "Administrator role updated",
        tone: "success",
      });
      setAssignModalOpen(false);
      setTargetUserId("");
      setAssignReason("");
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Role assignment rejected",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInviteSubmit = async () => {
    setSubmitting(true);
    try {
      await adminService.createInvitation({
        email: inviteEmail.trim(),
        roleKey: inviteRole,
        reason: inviteReason,
      });
      toast({
        title: "Admin invitation recorded",
        description:
          "Existing user or newly registered account with this email must be activated via Admin role assignment.",
        tone: "success",
      });
      setInviteOpen(false);
      setInviteEmail("");
      setInviteReason("");
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Invitation failed",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmStatus = async (reason: string) => {
    if (!statusModal) return;
    await adminService.assignOrUpdateRole({
      targetUserId: statusModal.userId,
      roleKey: statusModal.roleKey,
      status: statusModal.nextStatus,
      reason,
    });
    toast({
      title: `Administrator marked ${statusModal.nextStatus}`,
      tone: "success",
    });
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Admin &amp; Operator Access Control
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Assign server-verified administrative roles, invite staff, or suspend privileged accounts.
          </p>
        </div>

        {can("admins.manage") && can("roles.assign") ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setInviteOpen(true)}
            >
              <MailPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Invite Operator
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setTargetUserId("");
                setAssignReason("");
                setRoleKey("moderator");
                setAssignModalOpen(true);
              }}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Assign / Change Role
            </Button>
          </div>
        ) : null}
      </div>

      {loading || !data ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <h2 className="font-display text-sm font-bold text-slate-100">
              Assigned Administrators ({data.admins.length})
            </h2>
            {data.admins.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No admin assignments visible"
                description="Bootstrap a Super Admin using the secure CLI script."
              />
            ) : (
              <div className="mt-4 divide-y divide-violet-500/10">
                {data.admins.map((admin) => (
                  <div
                    key={admin.userId}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-100">
                          {admin.displayName} (@{admin.username})
                        </span>
                        <Badge variant="violet">{admin.roleKey}</Badge>
                        <Badge
                          variant={
                            admin.status === "active"
                              ? "success"
                              : admin.status === "suspended"
                                ? "coral"
                                : "default"
                          }
                        >
                          {admin.status}
                        </Badge>
                        {admin.userId === adminSession.userId ? (
                          <Badge variant="default">You</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {admin.userId} · {admin.email} · granted{" "}
                        {formatRelativeLabel(admin.createdAt)}
                      </p>
                      {admin.assignedReason ? (
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          Note: {admin.assignedReason}
                        </p>
                      ) : null}
                    </div>

                    {can("admins.manage") && can("roles.assign") ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setTargetUserId(admin.userId);
                            setRoleKey(admin.roleKey);
                            setAssignReason("");
                            setAssignModalOpen(true);
                          }}
                        >
                          Change Role
                        </Button>
                        {admin.status === "active" ? (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              setStatusModal({
                                userId: admin.userId,
                                username: admin.username,
                                roleKey: admin.roleKey,
                                nextStatus: "suspended",
                              })
                            }
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Suspend Admin
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              setStatusModal({
                                userId: admin.userId,
                                username: admin.username,
                                roleKey: admin.roleKey,
                                nextStatus: "active",
                              })
                            }
                          >
                            <UserCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Reactivate
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <h2 className="font-display text-sm font-bold text-slate-100">
              Pending &amp; Recorded Operator Invitations ({data.invitations.length})
            </h2>
            {data.invitations.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No pending administrator invitations recorded.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-violet-500/10 text-xs">
                {data.invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <span className="font-medium text-slate-100">
                        {inv.email}
                      </span>{" "}
                      <Badge variant="violet" className="ml-2">
                        {inv.roleKey}
                      </Badge>
                      <Badge variant="default" className="ml-1.5">
                        {inv.status}
                      </Badge>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {inv.inviteReason} · created{" "}
                        {formatRelativeLabel(inv.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="border-violet-500/30 bg-[#10111a] text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign / Update Administrator Role</DialogTitle>
            <DialogDescription className="text-slate-400">
              Verified server-side in PostgreSQL. Last active Super Admin cannot be downgraded or revoked.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="assign-uid" className="text-xs text-slate-300">
                Target Account UUID
              </Label>
              <Input
                id="assign-uid"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="Paste user UUID from /admin/users"
                className="border-violet-500/25 bg-[#08090f] font-mono text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assign-role" className="text-xs text-slate-300">
                Role
              </Label>
              <select
                id="assign-role"
                value={roleKey}
                onChange={(e) => setRoleKey(e.target.value as AdminRoleKey)}
                className="h-10 w-full rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-100"
              >
                {data?.roles.map((r) => (
                  <option key={r.roleKey} value={r.roleKey}>
                    {r.displayName} ({r.roleKey})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assign-reason" className="text-xs text-slate-300">
                Mandatory Audit Justification
              </Label>
              <Textarea
                id="assign-reason"
                rows={3}
                value={assignReason}
                onChange={(e) => setAssignReason(e.target.value)}
                placeholder="Why is this role assignment authorized?"
                className="border-violet-500/25 bg-[#08090f] text-xs text-slate-100"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={submitting}
              onClick={handleAssignSubmit}
            >
              {submitting ? "Updating..." : "Confirm Assignment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="border-violet-500/30 bg-[#10111a] text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite New Platform Operator</DialogTitle>
            <DialogDescription className="text-slate-400">
              Records an auditable invitation for an existing or upcoming VYBE staff account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-email" className="text-xs text-slate-300">
                Email Address
              </Label>
              <Input
                id="inv-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="operator@example.com"
                className="border-violet-500/25 bg-[#08090f] text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-role" className="text-xs text-slate-300">
                Intended Role
              </Label>
              <select
                id="inv-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as AdminRoleKey)}
                className="h-10 w-full rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-100"
              >
                {data?.roles.map((r) => (
                  <option key={r.roleKey} value={r.roleKey}>
                    {r.displayName} ({r.roleKey})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-reason" className="text-xs text-slate-300">
                Audit Reason
              </Label>
              <Textarea
                id="inv-reason"
                rows={3}
                value={inviteReason}
                onChange={(e) => setInviteReason(e.target.value)}
                className="border-violet-500/25 bg-[#08090f] text-xs text-slate-100"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={submitting}
              onClick={handleInviteSubmit}
            >
              {submitting ? "Sending..." : "Record Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminReasonModal
        open={Boolean(statusModal)}
        onOpenChange={(open) => {
          if (!open) setStatusModal(null);
        }}
        title={`${statusModal?.nextStatus === "suspended" ? "Suspend" : "Reactivate"} @${statusModal?.username ?? ""}`}
        description="Status change is logged permanently in the RBAC audit trail."
        confirmVariant={
          statusModal?.nextStatus === "suspended" ? "destructive" : "primary"
        }
        onConfirm={handleConfirmStatus}
      />
    </div>
  );
}

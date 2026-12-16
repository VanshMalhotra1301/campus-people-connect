"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Download,
  KeyRound,
  LogOut,
  Shield,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { performHardNavigation } from "@/lib/utilities/auth-redirect";
import { useAuth } from "@/providers/auth-provider";

export function AccountSettingsView() {
  const router = useRouter();
  const {
    account,
    profile,
    backendMode,
    updateOwnProfile,
    sendSupabasePasswordReset,
    exportUserDataJson,
    deleteOwnAccount,
    logout,
  } = useAuth();
  const { toast } = useToast();

  if (!account || !profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <AccountSettingsInner
      key={account.id}
      email={account.email}
      initialDisplayName={profile.displayName}
      initialUsername={profile.username}
      backendMode={backendMode}
      onSaveIdentity={async (displayName, username) => {
        await updateOwnProfile({
          ...profile,
          displayName: displayName.trim(),
          username: username.trim().toLowerCase(),
        });
      }}
      onResetPassword={async () => {
        const res = await sendSupabasePasswordReset(account.email);
        if (!res.ok) {
          throw new Error(res.message);
        }
      }}
      onExport={exportUserDataJson}
      onDeleteAccount={async () => {
        await deleteOwnAccount();
        performHardNavigation(SITE_CONFIG.routes.login, router.replace);
      }}
      onLogout={async () => {
        await logout();
        performHardNavigation(SITE_CONFIG.routes.login, router.replace);
      }}
      toast={toast}
    />
  );
}

function AccountSettingsInner({
  email,
  initialDisplayName,
  initialUsername,
  backendMode,
  onSaveIdentity,
  onResetPassword,
  onExport,
  onDeleteAccount,
  onLogout,
  toast,
}: {
  email: string;
  initialDisplayName: string;
  initialUsername: string;
  backendMode: string;
  onSaveIdentity: (displayName: string, username: string) => Promise<void>;
  onResetPassword: () => Promise<void>;
  onExport: () => string | null;
  onDeleteAccount: () => Promise<void>;
  onLogout: () => Promise<void>;
  toast: ReturnType<typeof useToast>["toast"];
}) {
  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [username, setUsername] = React.useState(initialUsername);
  const [saving, setSaving] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveIdentity(displayName, username);
      toast({
        title: "Account identity updated",
        description: "Display name and username saved.",
        tone: "success",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Check username availability.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    setResetting(true);
    try {
      await onResetPassword();
      toast({
        title: "Password reset requested",
        description: "Check your account email for password reset steps.",
        tone: "romance",
      });
    } catch (error) {
      toast({
        title: "Password reset unavailable",
        description: error instanceof Error ? error.message : "Try again later.",
      });
    } finally {
      setResetting(false);
    }
  };

  const handleExport = () => {
    const json = onExport();
    if (!json) return;
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vybe-account-${username}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Account export downloaded" });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Account & Credentials"
        title="Account settings"
        description="Manage your display name, unique username, password recovery, session state, and account lifecycle."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.settings}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Settings
            </Link>
          </Button>
        }
      />

      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <Shield className="h-4 w-4 text-[var(--accent-rose)]" />
            Identity Details
          </h2>
          <Badge variant="default">
            {backendMode === "supabase" ? "Supabase Auth" : "Demo Auth"}
          </Badge>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="acc-email">Private Account Email</Label>
            <Input id="acc-email" value={email} disabled />
            <p className="text-[11px] text-[var(--text-muted)]">
              Never displayed on your public profile or search results.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="acc-display">Display Name</Label>
              <Input
                id="acc-display"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                minLength={2}
                maxLength={60}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc-username">Username</Label>
              <Input
                id="acc-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={24}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" isLoading={saving}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Save Account Changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Security, Portability &amp; Lifecycle
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Password Reset
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Request a password recovery link without affecting signup workflows.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={resetting}
            onClick={() => void handlePasswordReset()}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Send Reset Email
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExport}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export My Data (JSON)
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void onLogout()}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </Button>
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Request Account Deletion
          </Button>
        </div>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request account deletion?</DialogTitle>
            <DialogDescription>
              This marks your account (@{username}) for deletion and ends your session immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={deleting}
              onClick={async () => {
                setDeleting(true);
                await onDeleteAccount();
              }}
            >
              Confirm Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Heart,
  Lock,
  ShieldAlert,
  Trash2,
  UserX,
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
import { Switch } from "@/components/ui/switch";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAuth } from "@/providers/auth-provider";
import { socialService } from "@/services/social/social.service";
import type {
  CloseFriendUser,
  SubmittedReportSummary,
  UserPreferences,
  UserPrivacySettings,
  VisibilityLevel,
} from "@/types";

const VISIBILITY_OPTIONS: Array<{ value: VisibilityLevel; label: string }> = [
  { value: "everyone", label: "Everyone" },
  { value: "connections", label: "Connections" },
  { value: "hidden", label: "Hidden" },
];

export function PrivacySettingsView() {
  const { account, privateProfile } = useAuth();

  if (!privateProfile || !account) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-72 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <PrivacySettingsInner
      key={account.id}
      accountUsername={account.username}
      ageConfirmed={account.consents.ageConfirmed18Plus}
      privateProfile={privateProfile}
    />
  );
}

function PrivacySettingsInner({
  accountUsername,
  ageConfirmed,
  privateProfile,
}: {
  accountUsername: string;
  ageConfirmed: boolean;
  privateProfile: NonNullable<ReturnType<typeof useAuth>["privateProfile"]>;
}) {
  const router = useRouter();
  const {
    backendMode,
    demoAccounts,
    updatePrivacyAndPreferences,
    toggleBlockUser,
    exportUserDataJson,
    deleteOwnAccount,
  } = useAuth();
  const { toast } = useToast();

  const [privacy, setPrivacy] = React.useState<UserPrivacySettings>(
    () => privateProfile.privacySettings,
  );
  const [prefs, setPrefs] = React.useState<UserPreferences>(
    () => privateProfile.preferences,
  );
  const [saving, setSaving] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [hiddenStoryUsers, setHiddenStoryUsers] = React.useState<
    CloseFriendUser[]
  >([]);
  const [submittedReports, setSubmittedReports] = React.useState<
    SubmittedReportSummary[]
  >([]);

  React.useEffect(() => {
    if (backendMode !== "supabase") return;
    let active = true;
    Promise.all([
      socialService.listStoryHiddenUsers().catch(() => []),
      socialService.getMySubmittedReports().catch(() => []),
    ]).then(([hidden, reports]) => {
      if (!active) return;
      setHiddenStoryUsers(hidden);
      setSubmittedReports(reports);
    });
    return () => {
      active = false;
    };
  }, [backendMode]);

  const saveAll = async () => {
    setSaving(true);
    try {
      await updatePrivacyAndPreferences({
        privacySettings: privacy,
        preferences: prefs,
      });
      toast({
        title: "Privacy & discovery settings saved",
        description: "Changes apply immediately across profile projections.",
        tone: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const json = exportUserDataJson();
    if (!json) return;
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vybe-export-${accountUsername}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "Data export downloaded",
      description:
        "Exported your profile, preferences, and consents (secrets excluded).",
      tone: "romance",
    });
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    await deleteOwnAccount();
    setDeleteDialogOpen(false);
    toast({
      title: "Demo account deleted",
      description: "Your demo session and local account were removed.",
    });
    router.push(SITE_CONFIG.routes.login);
  };

  const blockedUsers = privateProfile.blockedUserIds.map((id) => ({
    id,
    summary: demoAccounts.find((a) => a.userId === id),
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Privacy & Safety"
        title="Privacy, discovery & account safety"
        description="Manage who sees your profile fields, opt in to 18+ dating discovery, export your data, or manage blocked users."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={SITE_CONFIG.routes.settings}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Settings
            </Link>
          </Button>
        }
      />

      {/* Visibility Controls */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Public Field Visibility
          </h2>
        </div>

        {(
          [
            { key: "profileVisibility", label: "Overall profile visibility" },
            { key: "bioVisibility", label: "Biography visibility" },
            { key: "collegeVisibility", label: "College info visibility" },
            { key: "interestsVisibility", label: "Interests visibility" },
          ] as const
        ).map((field) => (
          <div
            key={field.key}
            className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3.5 sm:flex-row sm:items-center"
          >
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {field.label}
            </span>
            <div className="flex gap-1.5">
              {VISIBILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setPrivacy({ ...privacy, [field.key]: opt.value })
                  }
                  className={cn(
                    "cursor-pointer rounded-xl border px-3 py-1 text-xs font-medium",
                    privacy[field.key] === opt.value
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Show online status
            </span>
            <Switch
              checked={privacy.showOnlineStatus}
              onCheckedChange={(checked) =>
                setPrivacy({ ...privacy, showOnlineStatus: checked })
              }
              aria-label="Show online status"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Show activity &amp; mood
            </span>
            <Switch
              checked={privacy.showActivityStatus}
              onCheckedChange={(checked) =>
                setPrivacy({ ...privacy, showActivityStatus: checked })
              }
              aria-label="Show activity status"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Dating discovery visibility (18+)
            </span>
            <Switch
              disabled={!ageConfirmed}
              checked={privacy.datingDiscoveryVisible}
              onCheckedChange={(checked) =>
                setPrivacy({
                  ...privacy,
                  datingDiscoveryVisible: checked && ageConfirmed,
                })
              }
              aria-label="Dating discovery visibility"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Friendship discovery visibility
            </span>
            <Switch
              checked={privacy.friendshipDiscoveryVisible}
              onCheckedChange={(checked) =>
                setPrivacy({ ...privacy, friendshipDiscoveryVisible: checked })
              }
              aria-label="Friendship discovery visibility"
            />
          </div>
        </div>

        {/* Phase 6 Following & Stories Audience Rules */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Who can follow me
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "auto", label: "Match Profile" },
                  { id: "everyone", label: "Anyone" },
                  { id: "approval_required", label: "Approve Requests" },
                  { id: "nobody", label: "Nobody" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setPrivacy({ ...privacy, whoCanFollow: opt.id })
                  }
                  className={cn(
                    "cursor-pointer rounded-xl border px-2.5 py-1 text-[11px] font-medium",
                    (privacy.whoCanFollow ?? "auto") === opt.id
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Who can see my stories
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "everyone", label: "Everyone" },
                  { id: "followers", label: "Followers" },
                  { id: "close_friends", label: "Close Friends" },
                  { id: "hidden", label: "Hidden" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setPrivacy({ ...privacy, whoCanSeeStories: opt.id })
                  }
                  className={cn(
                    "cursor-pointer rounded-xl border px-2.5 py-1 text-[11px] font-medium",
                    (privacy.whoCanSeeStories ?? "everyone") === opt.id
                      ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Discovery Preferences */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <Heart className="h-4 w-4 text-[var(--accent-coral)]" aria-hidden="true" />
            Discovery Preferences (Private)
          </h2>
          <Badge variant="romantic">18+ Enforced</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pr-min-age">Min Age (18+)</Label>
            <Input
              id="pr-min-age"
              type="number"
              min={18}
              max={99}
              value={prefs.ageRangeMin}
              onChange={(e) => {
                const nextMin = Math.max(18, Number(e.target.value) || 18);
                setPrefs({
                  ...prefs,
                  ageRangeMin: nextMin,
                  ageRangeMax: Math.max(nextMin, prefs.ageRangeMax),
                });
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-max-age">Max Age</Label>
            <Input
              id="pr-max-age"
              type="number"
              min={18}
              max={99}
              value={prefs.ageRangeMax}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  ageRangeMax: Math.max(
                    prefs.ageRangeMin,
                    Number(e.target.value) || prefs.ageRangeMin,
                  ),
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-college">Optional College Filter</Label>
            <Input
              id="pr-college"
              value={prefs.preferredCollege ?? ""}
              onChange={(e) =>
                setPrefs({ ...prefs, preferredCollege: e.target.value })
              }
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/55 px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Enable 18+ Dating Discovery
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Self-declared 18+ adult consent required. Never displayed with email or DOB.
            </p>
          </div>
          <Switch
            disabled={!ageConfirmed}
            checked={prefs.datingDiscoveryEnabled}
            onCheckedChange={(checked) =>
              setPrefs({
                ...prefs,
                datingDiscoveryEnabled: checked && ageConfirmed,
              })
            }
            aria-label="Enable 18+ dating discovery"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={saving}
            onClick={() => void saveAll()}
          >
            Save Privacy &amp; Preferences
          </Button>
        </div>
      </Card>

      {/* Security Foundation: Blocking, Data Export, Deletion */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[var(--accent-violet)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Safety, Data Export &amp; Account Controls
          </h2>
        </div>

        {/* Blocked Users */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-4">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Blocked Users ({blockedUsers.length})
          </p>
          {blockedUsers.length === 0 ? (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              No blocked users. You can block anyone from their profile page.
            </p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {blockedUsers.map(({ id, summary }) => (
                <div
                  key={id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                    <UserX className="h-3.5 w-3.5 text-[var(--status-danger)]" aria-hidden="true" />
                    {summary
                      ? `${summary.displayName} (@${summary.username})`
                      : id}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void toggleBlockUser(id)}
                  >
                    Unblock
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Story Hidden Users */}
        {hiddenStoryUsers.length > 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-4">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Stories Hidden From ({hiddenStoryUsers.length})
            </p>
            <div className="mt-2 space-y-2">
              {hiddenStoryUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span>
                    {u.displayName} (@{u.username})
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void socialService
                        .manageStoryHiddenUser(u.id, false)
                        .then(() =>
                          setHiddenStoryUsers((prev) =>
                            prev.filter((item) => item.id !== u.id),
                          ),
                        );
                    }}
                  >
                    Unhide
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Reported Content History */}
        {submittedReports.length > 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-4">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Your Recent Safety Reports ({submittedReports.length})
            </p>
            <div className="mt-2 space-y-1.5">
              {submittedReports.slice(0, 6).map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-center justify-between text-xs text-[var(--text-secondary)]"
                >
                  <span>
                    {rep.targetType} • {rep.reason}
                  </span>
                  <Badge variant="default">{rep.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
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
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Demo Account
          </Button>
        </div>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete your demo account?</DialogTitle>
            <DialogDescription>
              This marks your demo account (@{accountUsername}) as deleted and
              ends your current session. Seeded demo accounts can still be
              restored by clearing browser storage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={deleting}
              onClick={() => void handleDeleteAccount()}
            >
              Confirm Deletion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

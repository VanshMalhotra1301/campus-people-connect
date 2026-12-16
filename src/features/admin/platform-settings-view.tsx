"use client";

import * as React from "react";
import { Flag, Save, SlidersHorizontal, ToggleLeft, ToggleRight } from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminSettingsAndFlags } from "@/types";

export function PlatformSettingsView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [data, setData] = React.useState<AdminSettingsAndFlags | null>(null);
  const [draftValues, setDraftValues] = React.useState<Record<string, string>>(
    {},
  );

  const [pendingAction, setPendingAction] = React.useState<
    | { kind: "flag"; flagKey: string; label: string; nextEnabled: boolean }
    | { kind: "setting"; key: string; parsedValue: unknown }
    | null
  >(null);

  const currentKey = `${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .getSettingsAndFlags()
      .then((res) => {
        if (!active) return;
        setData(res);
        const initial: Record<string, string> = {};
        for (const s of res.settings) {
          initial[s.key] =
            typeof s.value === "string"
              ? s.value
              : JSON.stringify(s.value);
        }
        setDraftValues(initial);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Could not load system settings",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, toast]);

  const handleConfirm = async (reason: string) => {
    if (!pendingAction) return;
    if (pendingAction.kind === "flag") {
      await adminService.toggleFeatureFlag(
        pendingAction.flagKey,
        pendingAction.nextEnabled,
        reason,
      );
      toast({
        title: `Feature flag ${pendingAction.flagKey} ${pendingAction.nextEnabled ? "enabled" : "disabled"}`,
        tone: "success",
      });
    } else {
      await adminService.updateSetting(
        pendingAction.key,
        pendingAction.parsedValue,
        reason,
      );
      toast({
        title: `Updated ${pendingAction.key}`,
        tone: "success",
      });
    }
    setRefreshTick((t) => t + 1);
  };

  const triggerSaveSetting = (key: string, originalValue: unknown) => {
    const raw = draftValues[key] ?? "";
    let parsed: unknown = raw;
    if (typeof originalValue === "number") {
      const n = Number(raw);
      if (Number.isNaN(n)) {
        toast({ title: `${key} must be a valid number` });
        return;
      }
      parsed = n;
    } else if (typeof originalValue === "boolean") {
      if (raw !== "true" && raw !== "false") {
        toast({ title: `${key} must be true or false` });
        return;
      }
      parsed = raw === "true";
    } else if (typeof originalValue === "object" && originalValue !== null) {
      try {
        parsed = JSON.parse(raw);
      } catch {
        toast({ title: `${key} requires valid JSON` });
        return;
      }
    }
    setPendingAction({ kind: "setting", key, parsedValue: parsed });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-50">
          System Settings &amp; Feature Flags
        </h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Live PostgreSQL configuration &amp; non-secret platform controls. Every update requires justification and writes to audit logs.
        </p>
      </div>

      {loading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-2xl bg-[#10111a]" />
          <Skeleton className="h-64 rounded-2xl bg-[#10111a]" />
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-violet-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-bold text-slate-100">
                Feature Flags ({data.flags.length})
              </h2>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {data.flags.map((flag) => (
                <div
                  key={flag.flagKey}
                  className="flex items-center justify-between gap-3 rounded-xl border border-violet-500/15 bg-[#08090f] p-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-100">
                        {flag.label}
                      </span>
                      <Badge variant={flag.isEnabled ? "success" : "coral"}>
                        {flag.isEnabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {flag.description}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-slate-500">
                      {flag.flagKey} · updated{" "}
                      {formatRelativeLabel(flag.updatedAt)}
                    </p>
                  </div>
                  {can("settings.manage") ? (
                    <Button
                      variant={flag.isEnabled ? "secondary" : "primary"}
                      size="sm"
                      onClick={() =>
                        setPendingAction({
                          kind: "flag",
                          flagKey: flag.flagKey,
                          label: flag.label,
                          nextEnabled: !flag.isEnabled,
                        })
                      }
                    >
                      {flag.isEnabled ? (
                        <>
                          <ToggleRight className="h-4 w-4" aria-hidden="true" />
                          Disable
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="h-4 w-4" aria-hidden="true" />
                          Enable
                        </>
                      )}
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-violet-400"
                aria-hidden="true"
              />
              <h2 className="font-display text-sm font-bold text-slate-100">
                Platform Controls &amp; Rate Limits ({data.settings.length})
              </h2>
            </div>
            <div className="mt-4 divide-y divide-violet-500/10">
              {data.settings.map((setting) => (
                <div
                  key={setting.key}
                  className="flex flex-col gap-3 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-slate-100">
                        {setting.key}
                      </span>
                      <Badge variant="default">{setting.category}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {setting.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 sm:w-80">
                    <Input
                      value={draftValues[setting.key] ?? ""}
                      onChange={(e) =>
                        setDraftValues((prev) => ({
                          ...prev,
                          [setting.key]: e.target.value,
                        }))
                      }
                      aria-label={`Value for ${setting.key}`}
                      className="border-violet-500/25 bg-[#08090f] font-mono text-xs text-slate-100"
                    />
                    {can("settings.manage") ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          triggerSaveSetting(setting.key, setting.value)
                        }
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <AdminReasonModal
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={
          pendingAction?.kind === "flag"
            ? `${pendingAction.nextEnabled ? "Enable" : "Disable"} ${pendingAction.label}`
            : `Update Setting ${pendingAction?.key ?? ""}`
        }
        description="Configuration changes affect live platform behavior and are recorded in immutable audit logs."
        confirmLabel="Apply Change"
        onConfirm={handleConfirm}
      />
    </div>
  );
}

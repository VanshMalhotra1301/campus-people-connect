"use client";

import * as React from "react";
import Link from "next/link";
import {
  EyeOff,
  Layers,
  Lock,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { AdminReasonModal } from "@/components/admin/admin-reason-modal";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminContentItem, AdminContentKind } from "@/types";

const CONTENT_TABS: Array<{ id: AdminContentKind; label: string }> = [
  { id: "posts", label: "Social Posts" },
  { id: "confessions", label: "Confessions" },
  { id: "comments", label: "Comments" },
  { id: "stories", label: "Stories" },
  { id: "circles", label: "Circles" },
  { id: "events", label: "Events" },
];

export function ContentManagerView({
  defaultKind = "posts",
  lockKind = false,
  title,
}: {
  defaultKind?: AdminContentKind;
  lockKind?: boolean;
  title?: string;
}) {
  const { can } = useAdminSession();
  const [kind, setKind] = React.useState<AdminContentKind>(defaultKind);
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<AdminContentItem[]>([]);

  const [pendingAction, setPendingAction] = React.useState<{
    item: AdminContentItem;
    action: "remove" | "restore" | "make_private" | "make_public";
  } | null>(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey = `${kind}:${debounced}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listContent(kind, debounced, 50)
      .then((res) => {
        if (!active) return;
        setItems(res);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, debounced, kind]);

  const handleConfirmAction = async (reason: string) => {
    if (!pendingAction) return;
    try {
      if (
        pendingAction.action === "make_private" ||
        pendingAction.action === "make_public"
      ) {
        await adminService.manageCircle(
          pendingAction.item.id,
          pendingAction.action,
          reason,
        );
      } else {
        await adminService.performContentAction({
          kind: pendingAction.item.kind,
          targetId: pendingAction.item.id,
          action: pendingAction.action,
          reason,
        });
      }
      toastSuccess();
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toastErr(error);
      throw error;
    }
  };

  const { toast } = useToast();
  const toastSuccess = () =>
    toast({
      title: "Content state updated",
      description: "Recorded in moderation & audit logs.",
      tone: "success",
    });
  const toastErr = (e: unknown) =>
    toast({
      title: "Content update failed",
      description: e instanceof Error ? e.message : "Permission error.",
    });

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <Badge variant="violet">Text-First Content Operations</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          {title ?? "Social & Content Management"}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Inspect, remove, or restore text-first content without exposing anonymous confession authorship.
        </p>

        {!lockKind ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {CONTENT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setKind(t.id)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
                  kind === t.id
                    ? "border-violet-500/50 bg-violet-600/25 text-violet-200"
                    : "border-white/10 bg-[#090a10] text-slate-400 hover:text-white",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${kind}...`}
            startIcon={<Search className="h-4 w-4" />}
            className="border-white/10 bg-[#090a10] text-slate-100"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-48 rounded-2xl bg-[#10111a]" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={`No ${kind} found`}
          description="Try clearing search keywords or switching content tabs."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isRemoved = item.status === "removed" || Boolean(item.deletedAt);
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-violet-500/20 bg-[#10111a] p-4"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {item.kind === "confession" ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-300">
                        <EyeOff className="h-3.5 w-3.5" />
                        {item.authorUsername}
                      </span>
                    ) : item.authorUserId ? (
                      <Link
                        href={`/admin/users/${item.authorUserId}`}
                        className="font-semibold text-violet-300 hover:underline"
                      >
                        @{item.authorUsername}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-300">
                        @{item.authorUsername}
                      </span>
                    )}
                    {item.category ? <Badge variant="default">{item.category}</Badge> : null}
                    <Badge variant={isRemoved ? "romantic" : "success"}>
                      {isRemoved ? "removed" : item.status}
                    </Badge>
                    <span className="font-mono text-[10px] text-slate-500">
                      {formatRelativeLabel(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {item.content}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {kind === "circles" && can("communities.manage") ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setPendingAction({
                          item,
                          action:
                            item.visibility === "private"
                              ? "make_public"
                              : "make_private",
                        })
                      }
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {item.visibility === "private"
                        ? "Restore Public"
                        : "Set Private / Suspend"}
                    </Button>
                  ) : null}

                  {kind !== "circles" &&
                  !isRemoved &&
                  (can("posts.remove") ||
                    (kind === "confessions" && can("confessions.moderate"))) ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setPendingAction({ item, action: "remove" })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  ) : null}

                  {kind !== "circles" &&
                  isRemoved &&
                  can("posts.restore") ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setPendingAction({ item, action: "restore" })}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminReasonModal
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={`Content Moderation: ${pendingAction?.action ?? ""}`}
        description="Document reason before altering visibility or moderation status."
        confirmLabel="Confirm"
        confirmVariant={
          pendingAction?.action === "restore" ? "primary" : "destructive"
        }
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}

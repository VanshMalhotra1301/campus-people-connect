"use client";

import * as React from "react";
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  Megaphone,
  Plus,
  Send,
} from "lucide-react";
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
import type { PlatformAnnouncementItem } from "@/types";

const CATEGORIES: PlatformAnnouncementItem["category"][] = [
  "Platform Updates",
  "Maintenance",
  "Community Guidelines",
  "New Features",
  "Safety Notices",
];

const AUDIENCES: Array<{
  id: PlatformAnnouncementItem["targetAudience"];
  label: string;
}> = [
  { id: "all", label: "All VYBE Users" },
  { id: "active", label: "Active Users Only" },
  { id: "dating_opt_in", label: "Dating Opted-In Users" },
  { id: "policy_affected", label: "Policy / Safety Affected" },
];

export function AnnouncementsView() {
  const { can } = useAdminSession();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<PlatformAnnouncementItem[]>([]);

  // Composer dialog state
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | undefined>(undefined);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [category, setCategory] =
    React.useState<PlatformAnnouncementItem["category"]>("Platform Updates");
  const [targetAudience, setTargetAudience] =
    React.useState<PlatformAnnouncementItem["targetAudience"]>("all");
  const [submitting, setSubmitting] = React.useState(false);

  const currentKey = `${refreshTick}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listAnnouncements()
      .then((res) => {
        if (!active) return;
        setItems(res);
        setLoadedKey(currentKey);
      })
      .catch((err) => {
        if (!active) return;
        setLoadedKey(currentKey);
        toast({
          title: "Could not load announcements",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [currentKey, toast]);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle("");
    setBody("");
    setCategory("Platform Updates");
    setTargetAudience("all");
    setComposerOpen(true);
  };

  const openEdit = (item: PlatformAnnouncementItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setCategory(item.category);
    setTargetAudience(item.targetAudience);
    setComposerOpen(true);
  };

  const handleSave = async (publishNow: boolean) => {
    setSubmitting(true);
    try {
      const result = await adminService.saveOrPublishAnnouncement({
        id: editingId,
        title,
        body,
        category,
        targetAudience,
        status: publishNow ? "published" : "draft",
      });
      toast({
        title: publishNow
          ? "Announcement published"
          : "Announcement saved as draft",
        description: publishNow
          ? `Broadcast dispatched to ${result.notifiedCount ?? 0} targeted accounts.`
          : "You can review and publish this draft anytime.",
        tone: "success",
      });
      setComposerOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Failed to save announcement",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatus = async (
    item: PlatformAnnouncementItem,
    nextStatus: "published" | "unpublished",
  ) => {
    try {
      const res = await adminService.saveOrPublishAnnouncement({
        id: item.id,
        title: item.title,
        body: item.body,
        category: item.category,
        targetAudience: item.targetAudience,
        status: nextStatus,
      });
      toast({
        title:
          nextStatus === "published"
            ? `Published to ${res.notifiedCount ?? 0} users`
            : "Announcement unpublished",
        tone: "success",
      });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast({
        title: "Status update failed",
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const filtered =
    statusFilter === "all"
      ? items
      : items.filter((item) => item.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Notifications &amp; Platform Announcements
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Draft, target, publish, or retract platform-wide safety notices and release updates.
          </p>
        </div>
        {can("notifications.publish") ? (
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Announcement
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-violet-500/20 bg-[#10111a] p-2">
        {(["all", "published", "draft", "unpublished"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={cn(
              "rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition",
              statusFilter === tab
                ? "bg-violet-500/25 text-violet-100"
                : "text-slate-400 hover:bg-violet-500/10 hover:text-slate-200",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl bg-[#10111a]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements found"
          description="Create a targeted announcement to communicate updates or safety guidance to VYBE members."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        item.status === "published"
                          ? "success"
                          : item.status === "draft"
                            ? "violet"
                            : "default"
                      }
                    >
                      {item.status}
                    </Badge>
                    <Badge variant="default">{item.category}</Badge>
                    <Badge variant="default">
                      audience: {item.targetAudience.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-[11px] text-slate-500">
                      by @{item.createdByUsername ?? "admin"} ·{" "}
                      {formatRelativeLabel(item.publishedAt ?? item.createdAt)}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-100">
                    {item.title}
                  </h2>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                    {item.body}
                  </p>
                </div>

                {can("notifications.publish") ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(item)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    {item.status !== "published" ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleQuickStatus(item, "published")}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Publish
                      </Button>
                    ) : (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleQuickStatus(item, "unpublished")}
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Unpublish
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="border-violet-500/30 bg-[#10111a] text-slate-100 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Platform Announcement" : "Create Platform Announcement"}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Published announcements trigger real database notifications to matching active user cohorts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ann-title" className="text-xs text-slate-300">
                Headline
              </Label>
              <Input
                id="ann-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Weekend Campus Maintenance Window"
                className="border-violet-500/25 bg-[#08090f] text-slate-100"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ann-category" className="text-xs text-slate-300">
                  Category
                </Label>
                <select
                  id="ann-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as PlatformAnnouncementItem["category"],
                    )
                  }
                  className="h-10 w-full rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ann-audience" className="text-xs text-slate-300">
                  Target Audience
                </Label>
                <select
                  id="ann-audience"
                  value={targetAudience}
                  onChange={(e) =>
                    setTargetAudience(
                      e.target.value as PlatformAnnouncementItem["targetAudience"],
                    )
                  }
                  className="h-10 w-full rounded-xl border border-violet-500/25 bg-[#08090f] px-3 text-xs text-slate-100"
                >
                  {AUDIENCES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-body" className="text-xs text-slate-300">
                Announcement Message
              </Label>
              <Textarea
                id="ann-body"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write concise, factual announcement details..."
                className="border-violet-500/25 bg-[#08090f] text-slate-100"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={() => handleSave(false)}
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={submitting}
              onClick={() => handleSave(true)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {submitting ? "Publishing..." : "Publish Announcement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

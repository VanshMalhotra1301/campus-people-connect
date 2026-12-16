"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, Shield, Users } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";
import { useAdminSession } from "@/providers/admin-provider";
import { formatRelativeLabel } from "@/repositories/dating/supabase-dating.repository";
import { adminService } from "@/services/admin/admin.service";
import type { AdminUserFilter, AdminUserSummary } from "@/types";

const FILTER_CHIPS: Array<{ id: AdminUserFilter; label: string }> = [
  { id: "all", label: "All Users" },
  { id: "active", label: "Active" },
  { id: "suspended", label: "Suspended" },
  { id: "banned", label: "Banned" },
  { id: "recent", label: "Recently Joined" },
  { id: "most_active", label: "Most Active" },
  { id: "private", label: "Private Profiles" },
  { id: "dating_enabled", label: "Dating 18+" },
  { id: "multi_reported", label: "2+ Reports" },
  { id: "moderated", label: "Moderated" },
];

export function UsersDirectoryView() {
  const { can } = useAdminSession();
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [filter, setFilter] = React.useState<AdminUserFilter>("all");
  const [offset, setOffset] = React.useState(0);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<AdminUserSummary[]>([]);
  const [total, setTotal] = React.useState(0);
  const limit = 25;

  React.useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(search.trim());
      setOffset(0);
    }, 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const currentKey = `${debounced}:${filter}:${offset}`;
  const loading = loadedKey !== currentKey;

  React.useEffect(() => {
    let active = true;
    adminService
      .listUsers({ search: debounced, filter, limit, offset })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setLoadedKey(currentKey);
      })
      .catch(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [currentKey, debounced, filter, offset]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-violet-500/25 bg-[#10111a] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="violet">User Operations Database</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold text-white">
              User Management ({total})
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {can("users.view_email")
                ? "Search by username, display name, User UUID, or authorized support email."
                : "Search by username, display name, or User UUID (emails restricted by RBAC)."}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              can("users.view_email")
                ? "Search @username, display name, UUID, or email..."
                : "Search @username, display name, or UUID..."
            }
            startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            className="border-white/10 bg-[#090a10] text-slate-100"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 vybe-scroll">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setFilter(chip.id);
                setOffset(0);
              }}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
                filter === chip.id
                  ? "border-violet-500/50 bg-violet-600/25 text-violet-200"
                  : "border-white/10 bg-[#090a10] text-slate-400 hover:text-white",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-16 w-full rounded-2xl bg-[#10111a]" />
          <Skeleton className="h-16 w-full rounded-2xl bg-[#10111a]" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching user accounts"
          description="Try broadening your search keyword or resetting user status filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-violet-500/20 bg-[#10111a]">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0d0e16] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Social / Dating</th>
                <th className="px-4 py-3">Safety</th>
                <th className="px-4 py-3">Joined / Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((u) => (
                <tr key={u.userId} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={u.avatarPath ?? undefined}
                        alt={u.displayName}
                        initials={getInitials(u.displayName)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-white">
                            {u.displayName}
                          </span>
                          {u.adminRole ? (
                            <Badge variant="violet">
                              <Shield className="mr-1 h-2.5 w-2.5" />
                              {u.adminRole}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="font-mono text-[11px] text-slate-400">
                          @{u.username}
                          {u.email ? ` • ${u.email}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        u.accountStatus === "active"
                          ? "success"
                          : u.accountStatus === "banned"
                            ? "romantic"
                            : "coral"
                      }
                    >
                      {u.accountStatus}
                    </Badge>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {u.profileVisibility === "connections"
                        ? "Private profile"
                        : u.profileVisibility}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    <p>
                      {u.followersCount} followers • {u.postsCount} posts
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Dating: {u.datingEnabled ? "Enabled" : "Off"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "font-semibold",
                        u.reportsCount > 0 ? "text-rose-300" : "text-slate-400",
                      )}
                    >
                      {u.reportsCount} reports
                    </span>
                    <p className="text-[10px] text-slate-500">
                      {u.moderationCount} enforcement logs
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    <p>{formatRelativeLabel(u.createdAt)}</p>
                    <p className="text-[10px] text-slate-500">
                      {u.lastSignInAt
                        ? `Last sign-in: ${formatRelativeLabel(u.lastSignInAt)}`
                        : "Never signed in"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="secondary" size="sm" asChild>
                      <Link href={`/admin/users/${u.userId}`}>Inspect</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-slate-400">
            <span>
              Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - limit))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={offset + limit >= total}
                onClick={() => setOffset((o) => o + limit)}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import { Check, KeyRound, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAdminSession } from "@/providers/admin-provider";
import { adminService } from "@/services/admin/admin.service";
import type { AdminRbacOverview } from "@/types";

export function RolesMatrixView() {
  const { session: adminSession } = useAdminSession();
  const { toast } = useToast();

  const [loaded, setLoaded] = React.useState(false);
  const [data, setData] = React.useState<AdminRbacOverview | null>(null);

  React.useEffect(() => {
    let active = true;
    adminService
      .getRbacOverview()
      .then((res) => {
        if (!active) return;
        setData(res);
        setLoaded(true);
      })
      .catch((err) => {
        if (!active) return;
        setLoaded(true);
        toast({
          title: "Could not load RBAC permission matrix",
          description: err instanceof Error ? err.message : undefined,
        });
      });
    return () => {
      active = false;
    };
  }, [toast]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-50">
          Roles &amp; Granular Permission Matrix
        </h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Live database mapping across all 5 administrative tiers and granular capabilities. Your current role:{" "}
          <span className="font-mono text-violet-300">
            {adminSession.roleKey}
          </span>
          .
        </p>
      </div>

      {!loaded || !data ? (
        <Skeleton className="h-96 rounded-2xl bg-[#10111a]" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {data.roles.map((r) => (
              <div
                key={r.roleKey}
                className="rounded-2xl border border-violet-500/20 bg-[#10111a] p-4"
              >
                <div className="flex items-center justify-between">
                  <KeyRound className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  <Badge variant="violet">Rank {r.hierarchyRank}</Badge>
                </div>
                <h2 className="mt-2 font-display text-sm font-bold text-slate-100">
                  {r.displayName}
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {r.description}
                </p>
                <p className="mt-2 font-mono text-[11px] text-violet-300">
                  {r.permissions.length} permissions
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-violet-500/20 bg-[#10111a]">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead className="border-b border-violet-500/20 bg-[#0b0c14] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Permission Key</th>
                  <th className="px-4 py-3">Category</th>
                  {data.roles.map((r) => (
                    <th key={r.roleKey} className="px-3 py-3 text-center">
                      {r.displayName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-500/10">
                {data.allPermissions.map((perm) => (
                  <tr key={perm.permissionKey} className="hover:bg-violet-500/5">
                    <td className="px-4 py-2.5">
                      <p className="font-mono font-semibold text-slate-200">
                        {perm.permissionKey}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {perm.description}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="default">{perm.category}</Badge>
                    </td>
                    {data.roles.map((role) => {
                      const has = role.permissions.includes(perm.permissionKey);
                      return (
                        <td
                          key={role.roleKey}
                          className="px-3 py-2.5 text-center"
                        >
                          {has ? (
                            <Check
                              className="mx-auto h-4 w-4 text-emerald-400"
                              aria-label="Allowed"
                            />
                          ) : (
                            <Minus
                              className="mx-auto h-3.5 w-3.5 text-slate-600"
                              aria-label="Denied"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

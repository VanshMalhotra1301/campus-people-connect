import * as React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireServerAdminRoute } from "@/lib/admin/server-auth";
import type { AdminPermissionKey } from "@/types";

async function AdminPermissionGateContent({
  path,
  permission,
  children,
}: {
  path: string;
  permission?: AdminPermissionKey;
  children: React.ReactNode;
}) {
  const { authorized, missingPermission, adminSession } =
    await requireServerAdminRoute(path, permission);

  if (!authorized) {
    return (
      <div className="rounded-3xl border border-rose-500/30 bg-[#10111a] p-6 text-slate-100">
        <div className="flex items-center gap-3 text-rose-300">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold">
            Insufficient Administrative Permission
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Role <span className="font-mono text-violet-300">{adminSession.roleKey}</span> does not
          have permission{" "}
          <span className="font-mono text-rose-300">
            {missingPermission ?? permission}
          </span>{" "}
          to open this module.
        </p>
        <Button variant="secondary" size="sm" className="mt-4" asChild>
          <Link href="/admin">Back to Command Centre</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Server permission guard wrapped in Suspense so dynamic cookie/session reads satisfy
 * Next.js 16 cacheComponents streaming boundaries on every protected admin route.
 */
export function AdminPermissionGate({
  path,
  permission,
  children,
}: {
  path: string;
  permission?: AdminPermissionKey;
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-14 w-full rounded-2xl bg-[#10111a]" />
          <Skeleton className="h-64 w-full rounded-3xl bg-[#10111a]" />
        </div>
      }
    >
      <AdminPermissionGateContent path={path} permission={permission}>
        {children}
      </AdminPermissionGateContent>
    </React.Suspense>
  );
}

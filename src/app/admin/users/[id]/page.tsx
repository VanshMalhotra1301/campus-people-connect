import * as React from "react";
import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { UserDetailView } from "@/features/admin/user-detail-view";

export const metadata: Metadata = {
  title: "User Inspection",
};

async function AdminUserDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AdminPermissionGate path={`/admin/users/${id}`} permission="users.view">
      <UserDetailView userId={id} />
    </AdminPermissionGate>
  );
}

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-3xl bg-[#10111a]" />
          <Skeleton className="h-64 w-full rounded-3xl bg-[#10111a]" />
        </div>
      }
    >
      <AdminUserDetailContent params={params} />
    </React.Suspense>
  );
}

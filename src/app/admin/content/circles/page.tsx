import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Circles Community",
};

export default function AdminContentCirclesPage() {
  return (
    <AdminPermissionGate path="/admin/content/circles" permission="posts.view">
      <ContentManagerView
        defaultKind="circles"
        lockKind
        title="Campus Circles Manager"
      />
    </AdminPermissionGate>
  );
}

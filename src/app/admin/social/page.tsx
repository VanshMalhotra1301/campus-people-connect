import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Social Management",
};

export default function AdminSocialPage() {
  return (
    <AdminPermissionGate path="/admin/social" permission="posts.view">
      <ContentManagerView
        defaultKind="posts"
        title="Social Management"
      />
    </AdminPermissionGate>
  );
}

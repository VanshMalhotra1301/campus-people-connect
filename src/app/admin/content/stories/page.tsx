import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Stories Manager",
};

export default function AdminContentStoriesPage() {
  return (
    <AdminPermissionGate path="/admin/content/stories" permission="posts.view">
      <ContentManagerView
        defaultKind="stories"
        lockKind
        title="Text Stories Manager"
      />
    </AdminPermissionGate>
  );
}

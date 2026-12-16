import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Comments Manager",
};

export default function AdminContentCommentsPage() {
  return (
    <AdminPermissionGate path="/admin/content/comments" permission="posts.view">
      <ContentManagerView
        defaultKind="comments"
        lockKind
        title="Comments Manager"
      />
    </AdminPermissionGate>
  );
}

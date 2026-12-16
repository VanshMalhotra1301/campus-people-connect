import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Posts Manager",
};

export default function AdminContentPostsPage() {
  return (
    <AdminPermissionGate path="/admin/content/posts" permission="posts.view">
      <ContentManagerView
        defaultKind="posts"
        lockKind
        title="Posts Manager"
      />
    </AdminPermissionGate>
  );
}

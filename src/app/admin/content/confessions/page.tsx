import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Confessions & Privacy Audit",
};

export default function AdminContentConfessionsPage() {
  return (
    <AdminPermissionGate
      path="/admin/content/confessions"
      permission="confessions.moderate"
    >
      <ContentManagerView
        defaultKind="confessions"
        lockKind
        title="Confessions & Privacy-Safe Moderation"
      />
    </AdminPermissionGate>
  );
}

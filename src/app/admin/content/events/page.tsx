import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ContentManagerView } from "@/features/admin/content-manager-view";

export const metadata: Metadata = {
  title: "Events Oversight",
};

export default function AdminContentEventsPage() {
  return (
    <AdminPermissionGate path="/admin/content/events" permission="posts.view">
      <ContentManagerView
        defaultKind="events"
        lockKind
        title="Campus Events Oversight"
      />
    </AdminPermissionGate>
  );
}

import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { AnnouncementsView } from "@/features/admin/announcements-view";

export const metadata: Metadata = {
  title: "Announcements",
};

export default function AdminAnnouncementsPage() {
  return (
    <AdminPermissionGate
      path="/admin/announcements"
      permission="notifications.publish"
    >
      <AnnouncementsView />
    </AdminPermissionGate>
  );
}

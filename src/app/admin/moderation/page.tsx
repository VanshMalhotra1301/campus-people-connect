import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ModerationCentreView } from "@/features/admin/moderation-centre-view";

export const metadata: Metadata = {
  title: "Moderation Centre",
};

export default function AdminModerationPage() {
  return (
    <AdminPermissionGate path="/admin/moderation" permission="reports.review">
      <ModerationCentreView />
    </AdminPermissionGate>
  );
}

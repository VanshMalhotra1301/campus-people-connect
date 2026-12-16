import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { ModerationCentreView } from "@/features/admin/moderation-centre-view";

export const metadata: Metadata = {
  title: "Reports Queue",
};

export default function AdminReportsPage() {
  return (
    <AdminPermissionGate path="/admin/reports" permission="reports.review">
      <ModerationCentreView
        title="Reports Queue"
        subtitle="Prioritized queue of user-submitted safety, abuse, and policy reports across VYBE."
      />
    </AdminPermissionGate>
  );
}

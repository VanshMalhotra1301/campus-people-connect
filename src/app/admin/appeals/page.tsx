import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { AppealsView } from "@/features/admin/appeals-view";

export const metadata: Metadata = {
  title: "Appeals Review",
};

export default function AdminAppealsPage() {
  return (
    <AdminPermissionGate path="/admin/appeals" permission="appeals.review">
      <AppealsView />
    </AdminPermissionGate>
  );
}

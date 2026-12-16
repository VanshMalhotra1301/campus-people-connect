import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { OperationsView } from "@/features/admin/operations-view";

export const metadata: Metadata = {
  title: "Database & Operations",
};

export default function AdminOperationsPage() {
  return (
    <AdminPermissionGate path="/admin/operations" permission="operations.view">
      <OperationsView />
    </AdminPermissionGate>
  );
}

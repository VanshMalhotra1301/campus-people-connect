import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { DatingManagementView } from "@/features/admin/dating-management-view";

export const metadata: Metadata = {
  title: "Dating Management",
};

export default function AdminDatingPage() {
  return (
    <AdminPermissionGate path="/admin/dating" permission="dating.moderate">
      <DatingManagementView />
    </AdminPermissionGate>
  );
}

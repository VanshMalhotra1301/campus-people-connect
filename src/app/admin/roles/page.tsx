import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { RolesMatrixView } from "@/features/admin/roles-matrix-view";

export const metadata: Metadata = {
  title: "Roles & Permissions",
};

export default function AdminRolesPage() {
  return (
    <AdminPermissionGate path="/admin/roles">
      <RolesMatrixView />
    </AdminPermissionGate>
  );
}

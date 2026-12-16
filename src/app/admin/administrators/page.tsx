import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { AdministratorsView } from "@/features/admin/administrators-view";

export const metadata: Metadata = {
  title: "Administrators",
};

export default function AdminAdministratorsPage() {
  return (
    <AdminPermissionGate
      path="/admin/administrators"
      permission="admins.manage"
    >
      <AdministratorsView />
    </AdminPermissionGate>
  );
}

import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { UsersDirectoryView } from "@/features/admin/users-directory-view";

export const metadata: Metadata = {
  title: "User Management",
};

export default function AdminUsersPage() {
  return (
    <AdminPermissionGate path="/admin/users" permission="users.view">
      <UsersDirectoryView />
    </AdminPermissionGate>
  );
}

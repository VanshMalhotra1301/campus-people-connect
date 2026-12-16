import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { PlatformSettingsView } from "@/features/admin/platform-settings-view";

export const metadata: Metadata = {
  title: "System Settings & Feature Flags",
};

export default function AdminSettingsPage() {
  return (
    <AdminPermissionGate path="/admin/settings" permission="settings.manage">
      <PlatformSettingsView />
    </AdminPermissionGate>
  );
}

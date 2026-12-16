import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { PrivacyComplianceView } from "@/features/admin/privacy-compliance-view";

export const metadata: Metadata = {
  title: "Privacy & Compliance",
};

export default function AdminPrivacyPage() {
  return (
    <AdminPermissionGate
      path="/admin/privacy"
      permission="privacy_requests.manage"
    >
      <PrivacyComplianceView />
    </AdminPermissionGate>
  );
}

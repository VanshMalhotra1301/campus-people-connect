import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { AuditLogsView } from "@/features/admin/audit-logs-view";

export const metadata: Metadata = {
  title: "Audit Logs",
};

export default function AdminAuditLogsPage() {
  return (
    <AdminPermissionGate
      path="/admin/audit-logs"
      permission="audit_logs.view"
    >
      <AuditLogsView />
    </AdminPermissionGate>
  );
}

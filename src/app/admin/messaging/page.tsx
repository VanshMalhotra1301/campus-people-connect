import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { MessagingSafetyView } from "@/features/admin/messaging-safety-view";

export const metadata: Metadata = {
  title: "Messaging Safety",
};

export default function AdminMessagingPage() {
  return (
    <AdminPermissionGate
      path="/admin/messaging"
      permission="messaging.safety_view"
    >
      <MessagingSafetyView />
    </AdminPermissionGate>
  );
}

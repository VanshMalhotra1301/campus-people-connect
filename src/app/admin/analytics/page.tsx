import type { Metadata } from "next";
import { AdminPermissionGate } from "@/components/admin/admin-permission-gate";
import { AnalyticsView } from "@/features/admin/analytics-view";

export const metadata: Metadata = {
  title: "Analytics & Insights",
};

export default function AdminAnalyticsPage() {
  return (
    <AdminPermissionGate path="/admin/analytics" permission="analytics.view">
      <AnalyticsView />
    </AdminPermissionGate>
  );
}

import type { Metadata } from "next";
import { NotificationSettingsView } from "@/features/notifications/notification-settings-view";

export const metadata: Metadata = {
  title: "Notification Settings",
  description: "Configure social, dating, messaging, story, and circle alerts.",
};

export default function NotificationSettingsPage() {
  return <NotificationSettingsView />;
}

import type { Metadata } from "next";
import { NotificationsCentreView } from "@/features/notifications/notifications-centre-view";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Social, dating, messaging, and community alerts.",
};

export default function NotificationsPage() {
  return <NotificationsCentreView />;
}

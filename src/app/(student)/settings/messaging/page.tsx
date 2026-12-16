import type { Metadata } from "next";
import { MessagingSettingsView } from "@/features/messaging/messaging-settings-view";

export const metadata: Metadata = {
  title: "Messaging Settings",
  description:
    "Control incoming message requests, read receipts, and online presence.",
};

export default function MessagingSettingsPage() {
  return <MessagingSettingsView />;
}

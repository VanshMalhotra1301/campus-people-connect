import type { Metadata } from "next";
import { AccountSettingsView } from "@/features/profiles/account-settings-view";

export const metadata: Metadata = {
  title: "Account Settings",
  description: "Manage username, password recovery, and account security.",
};

export default function AccountSettingsPage() {
  return <AccountSettingsView />;
}

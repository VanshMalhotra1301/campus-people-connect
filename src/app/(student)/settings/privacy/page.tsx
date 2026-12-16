import type { Metadata } from "next";
import { PrivacySettingsView } from "@/features/profiles/privacy-settings-view";

export const metadata: Metadata = {
  title: "Privacy & Safety Settings",
  description: "Manage profile visibility, discovery settings, and safety controls.",
};

export default function PrivacySettingsPage() {
  return <PrivacySettingsView />;
}

import type { Metadata } from "next";
import { SettingsView } from "@/features/profiles/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Switch themes and configure VYBE preferences.",
};

export default function SettingsPage() {
  return <SettingsView />;
}

import type { Metadata } from "next";
import { FollowerSettingsView } from "@/features/profiles/followers-settings-view";

export const metadata: Metadata = {
  title: "Followers & Close Friends",
  description: "Approve follow requests, search followers, and curate Close Friends.",
};

export default function FollowersSettingsPage() {
  return <FollowerSettingsView />;
}

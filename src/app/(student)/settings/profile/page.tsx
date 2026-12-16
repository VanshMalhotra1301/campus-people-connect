import type { Metadata } from "next";
import { ProfileEditorView } from "@/features/profiles/profile-editor-view";

export const metadata: Metadata = {
  title: "Edit Profile",
  description: "Edit your VYBE profile, photos, interests, and prompts.",
};

export default function ProfileSettingsPage() {
  return <ProfileEditorView />;
}

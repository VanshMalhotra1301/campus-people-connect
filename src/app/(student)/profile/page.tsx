import type { Metadata } from "next";
import { ProfileView } from "@/features/profiles/profile-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your profile, prompts, gallery, and completion score on VYBE.",
};

export default function ProfilePage() {
  return <ProfileView />;
}

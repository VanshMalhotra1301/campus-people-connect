import type { Metadata } from "next";
import { DatingPreferencesView } from "@/features/dating/dating-preferences-view";

export const metadata: Metadata = {
  title: "Dating Preferences",
  description:
    "Configure opt-in 18+ dating mode, age bounds, intentions, and pause controls.",
};

export default function DatingPreferencesPage() {
  return <DatingPreferencesView />;
}

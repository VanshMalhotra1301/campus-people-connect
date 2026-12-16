import type { Metadata } from "next";
import { ActivityView } from "@/features/activity/activity-view";

export const metadata: Metadata = {
  title: "Activity",
  description: "Your personal campus activity timeline on VYBE.",
};

export default function ActivityPage() {
  return <ActivityView />;
}

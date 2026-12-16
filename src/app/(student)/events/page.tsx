import type { Metadata } from "next";
import { EventsView } from "@/features/events/events-view";

export const metadata: Metadata = {
  title: "Events",
  description: "Public campus socials, study sessions, and student meetups.",
};

export default function EventsPage() {
  return <EventsView />;
}

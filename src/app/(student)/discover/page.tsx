import type { Metadata } from "next";
import { DiscoverView } from "@/features/discovery/discover-view";

export const metadata: Metadata = {
  title: "Discover",
  description: "Browse student profiles and shared interests on VYBE.",
};

export default function DiscoverPage() {
  return <DiscoverView />;
}

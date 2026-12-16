import type { Metadata } from "next";
import { MatchesView } from "@/features/matching/matches-view";

export const metadata: Metadata = {
  title: "Matches",
  description: "View your real mutual matches and dating connections on VYBE.",
};

export default function MatchesPage() {
  return <MatchesView />;
}

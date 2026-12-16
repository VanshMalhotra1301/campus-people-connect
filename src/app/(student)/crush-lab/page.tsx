import type { Metadata } from "next";
import { CrushLabView } from "@/features/dating/crush-lab-view";

export const metadata: Metadata = {
  title: "Crush Lab",
  description:
    "Daily Crush, photo-hidden Blind Match, First Move compliments, and Vibe compatibility.",
};

export default function CrushLabPage() {
  return <CrushLabView />;
}

import type { Metadata } from "next";
import { ExperienceSections } from "@/features/landing/experience-sections";
import { HeroSection } from "@/features/landing/hero-section";

export const metadata: Metadata = {
  title: "VYBE — Your Campus Has a New Vibe",
  description:
    "Meet new people. Find your people. Share secrets, discover connections and experience campus life differently.",
};

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <ExperienceSections />
    </>
  );
}

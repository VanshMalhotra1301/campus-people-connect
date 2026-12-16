import type { Metadata } from "next";
import { ConfessionsView } from "@/features/confessions/confessions-view";
import { getStudentShellBootstrap } from "@/services";

export const metadata: Metadata = {
  title: "Confessions",
  description: "Anonymous student confessions, polls, and reactions.",
};

export default async function ConfessionsPage() {
  const { confessions } = await getStudentShellBootstrap();
  return <ConfessionsView fallbackConfessions={confessions} />;
}

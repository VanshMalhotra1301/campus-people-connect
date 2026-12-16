import type { Metadata } from "next";
import { CommandCentreView } from "@/features/admin/command-centre-view";

export const metadata: Metadata = {
  title: "Command Centre",
};

export default function AdminOverviewPage() {
  return <CommandCentreView />;
}

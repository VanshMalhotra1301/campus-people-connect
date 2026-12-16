import type { Metadata } from "next";
import { SecretAdmirersView } from "@/features/dating/secret-admirers-view";

export const metadata: Metadata = {
  title: "Secret Admirers",
  description:
    "Private secret crushes that reveal identities strictly on mutual interest.",
};

export default function SecretAdmirersPage() {
  return <SecretAdmirersView />;
}

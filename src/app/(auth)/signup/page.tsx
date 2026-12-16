import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { SignupForm } from "@/features/auth/signup-form";

export const metadata: Metadata = {
  title: "Join VYBE",
  description: "Create your VYBE account with any email address.",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Join VYBE"
      subtitle="Create your account using any ordinary email address — no verification delays."
    >
      <SignupForm />
    </AuthShell>
  );
}

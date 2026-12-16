import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { RouteGuard } from "@/features/auth/route-guard";
import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Personalize your VYBE profile, interests, and privacy.",
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-12 h-96 max-w-3xl rounded-3xl" />}>
      <RouteGuard>
        <OnboardingWizard />
      </RouteGuard>
    </Suspense>
  );
}

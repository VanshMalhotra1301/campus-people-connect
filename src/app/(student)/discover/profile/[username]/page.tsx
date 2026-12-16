import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { DatingProfileView } from "@/features/dating/dating-profile-view";
import { SEEDED_STUDENT_PROFILES } from "@/mock-data/demo-users";

export const metadata: Metadata = {
  title: "Dating Profile",
  description: "View privacy-safe dating profile compatibility and prompts.",
};

export function generateStaticParams() {
  return SEEDED_STUDENT_PROFILES.map((profile) => ({
    username: profile.username,
  }));
}

async function DatingProfileLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return <DatingProfileView username={username} />;
}

export default function DatingProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <DatingProfileLoader params={params} />
    </Suspense>
  );
}

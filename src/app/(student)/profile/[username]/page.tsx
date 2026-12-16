import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { UsernameProfileClient } from "@/features/profiles/username-profile-client";
import { SEEDED_STUDENT_PROFILES } from "@/mock-data/demo-users";

export const metadata: Metadata = {
  title: "Profile",
  description: "View a student profile on VYBE.",
};

export function generateStaticParams() {
  return SEEDED_STUDENT_PROFILES.map((profile) => ({
    username: profile.username,
  }));
}

async function UsernameProfileLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return <UsernameProfileClient username={username} />;
}

export default function UsernameProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
      }
    >
      <UsernameProfileLoader params={params} />
    </Suspense>
  );
}

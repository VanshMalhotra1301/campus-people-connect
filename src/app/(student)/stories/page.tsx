import * as React from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { StoriesView } from "@/features/stories/stories-view";

export const metadata: Metadata = {
  title: "Stories",
  description: "24-hour text-only campus stories, moods, and questions.",
};

export default function StoriesPage() {
  return (
    <React.Suspense
      fallback={<Skeleton className="h-[460px] w-full rounded-3xl" />}
    >
      <StoriesView />
    </React.Suspense>
  );
}

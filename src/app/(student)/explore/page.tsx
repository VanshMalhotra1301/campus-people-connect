import * as React from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ExploreSearchView } from "@/features/explore/explore-search-view";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Discover students, trending tags, Campus Circles, interests, and events.",
};

export default function ExplorePage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
      <ExploreSearchView initialTitle="Explore VYBE" />
    </React.Suspense>
  );
}

import * as React from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ExploreSearchView } from "@/features/explore/explore-search-view";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search people, posts, hashtags, confessions, circles, and events on VYBE.",
};

export default function SearchPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
      <ExploreSearchView initialTitle="Search Campus" />
    </React.Suspense>
  );
}

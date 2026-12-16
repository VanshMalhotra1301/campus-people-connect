import * as React from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { CirclesView } from "@/features/circles/circles-view";

export const metadata: Metadata = {
  title: "Campus Circles",
  description: "Text-only interest-based student communities and discussions.",
};

export default function CommunitiesPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
      <CirclesView />
    </React.Suspense>
  );
}

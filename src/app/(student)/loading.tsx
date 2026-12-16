import {
  PostCardSkeleton,
  ProfileCardSkeleton,
  Skeleton,
} from "@/components/ui/skeleton";

export default function StudentLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-28 w-full rounded-3xl" />
      <Skeleton className="h-24 w-full rounded-3xl" />
      <PostCardSkeleton />
      <ProfileCardSkeleton />
    </div>
  );
}

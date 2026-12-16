import { Suspense } from "react";
import { ErrorBoundary } from "@/components/common/error-boundary";
import { LeftSidebar } from "@/components/layout/left-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { RightSidebar } from "@/components/layout/right-sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { Skeleton } from "@/components/ui/skeleton";
import { RouteGuard } from "@/features/auth/route-guard";
import { CreatePostModal } from "@/features/feed/create-post-modal";
import { StudentUIProvider } from "@/stores/student-ui.store";

function StudentShellFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4">
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
      </div>
    </div>
  );
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<StudentShellFallback />}>
      <RouteGuard>
        <StudentUIProvider>
          <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
            <LeftSidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <TopNavbar />
              <div className="mx-auto flex w-full max-w-[1160px] flex-1 gap-6 px-4 py-5 pb-24 sm:px-6 md:pb-10">
                <main className="min-w-0 flex-1">
                  <ErrorBoundary>{children}</ErrorBoundary>
                </main>
                <RightSidebar />
              </div>
            </div>
            <MobileBottomNav />
            <CreatePostModal />
          </div>
        </StudentUIProvider>
      </RouteGuard>
    </Suspense>
  );
}

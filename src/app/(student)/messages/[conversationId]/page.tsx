import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { MessagesView } from "@/features/messaging/messages-view";

export const metadata: Metadata = {
  title: "Chat",
  description: "Private real-time VYBE text conversation.",
};

async function ConversationLoader({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return <MessagesView activeConversationId={conversationId} />;
}

export default function ConversationDetailPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
          <Skeleton className="hidden h-[76vh] rounded-3xl lg:block" />
          <Skeleton className="h-[76vh] w-full rounded-3xl" />
        </div>
      }
    >
      <ConversationLoader params={params} />
    </Suspense>
  );
}

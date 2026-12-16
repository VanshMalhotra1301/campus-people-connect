import type { Metadata } from "next";
import { MessageRequestsView } from "@/features/messaging/message-requests-view";

export const metadata: Metadata = {
  title: "Message Requests",
  description: "Approve, decline, cancel, or send consent-first message requests.",
};

export default function MessageRequestsPage() {
  return <MessageRequestsView />;
}

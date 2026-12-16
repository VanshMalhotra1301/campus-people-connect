import type { Metadata } from "next";
import { MessagesView } from "@/features/messaging/messages-view";

export const metadata: Metadata = {
  title: "Messages",
  description:
    "Text-only real-time campus direct messages, bundled stickers, and Wingmate.",
};

export default function MessagesPage() {
  return <MessagesView />;
}

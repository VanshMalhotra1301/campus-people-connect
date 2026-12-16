import type { Metadata } from "next";
import { DatingLikesView } from "@/features/dating/dating-likes-view";

export const metadata: Metadata = {
  title: "Sent Likes",
  description: "Track your sent likes and super likes on VYBE.",
};

export default function DatingLikesPage() {
  return <DatingLikesView />;
}

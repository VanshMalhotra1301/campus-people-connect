import { postRepository } from "@/repositories";
import type { FeedTab, Post } from "@/types";

export async function getHomeFeedData() {
  const [posts, stories] = await Promise.all([
    postRepository.getFeedPosts(),
    postRepository.getStories(),
  ]);

  return { posts, stories };
}

export function filterPostsByTabAndQuery(
  posts: Post[],
  tab: FeedTab,
  query: string,
): Post[] {
  const normalizedQuery = query.trim().toLowerCase();

  return posts.filter((post) => {
    const matchesTab =
      tab === "for-you" || tab === "confessions"
        ? true
        : post.feedCategory === tab;

    if (!matchesTab) return false;
    if (!normalizedQuery) return true;

    return (
      post.content.toLowerCase().includes(normalizedQuery) ||
      post.author.name.toLowerCase().includes(normalizedQuery) ||
      post.author.major.toLowerCase().includes(normalizedQuery) ||
      post.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery)) ||
      (post.locationTag?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });
}

"use client";

import * as React from "react";
import { CURRENT_USER_PROFILE, MOCK_POSTS } from "@/mock-data";
import type { CreatePostInput } from "@/lib/validation/post";
import { useAuth } from "@/providers/auth-provider";
import type { FeedTab, Post, SocialFeedSortTab } from "@/types";

interface StudentUIState {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeFeedTab: FeedTab;
  setActiveFeedTab: (tab: FeedTab) => void;
  activeSocialTab: SocialFeedSortTab;
  setActiveSocialTab: (tab: SocialFeedSortTab) => void;
  isCreatePostOpen: boolean;
  setCreatePostOpen: (open: boolean) => void;
  feedRevision: number;
  bumpFeedRevision: () => void;
  posts: Post[];
  toggleLikePost: (postId: string) => void;
  toggleBookmarkPost: (postId: string) => void;
  addPrototypePost: (input: CreatePostInput) => void;
}

const StudentUIContext = React.createContext<StudentUIState | null>(null);

export function StudentUIProvider({
  children,
  initialPosts = MOCK_POSTS,
}: {
  children: React.ReactNode;
  initialPosts?: Post[];
}) {
  const { profile } = useAuth();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeFeedTab, setActiveFeedTab] = React.useState<FeedTab>("for-you");
  const [activeSocialTab, setActiveSocialTab] =
    React.useState<SocialFeedSortTab>("for-you");
  const [isCreatePostOpen, setCreatePostOpen] = React.useState(false);
  const [feedRevision, setFeedRevision] = React.useState(0);
  const [posts, setPosts] = React.useState<Post[]>(initialPosts);

  const bumpFeedRevision = React.useCallback(() => {
    setFeedRevision((rev) => rev + 1);
  }, []);

  const toggleLikePost = React.useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.isLiked;
        return {
          ...post,
          isLiked: nextLiked,
          likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
        };
      }),
    );
  }, []);

  const toggleBookmarkPost = React.useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, isBookmarked: !post.isBookmarked }
          : post,
      ),
    );
  }, []);

  const addPrototypePost = React.useCallback(
    (input: CreatePostInput) => {
      const newPost: Post = {
        id: `post-proto-${Date.now()}`,
        author: {
          id: profile?.userId ?? CURRENT_USER_PROFILE.id,
          name: profile?.displayName ?? CURRENT_USER_PROFILE.name,
          handle: profile?.username ?? CURRENT_USER_PROFILE.handle,
          avatarUrl: profile?.avatarUrl ?? CURRENT_USER_PROFILE.avatarUrl,
          initials: profile?.initials ?? CURRENT_USER_PROFILE.initials,
          major: profile?.college?.department ?? CURRENT_USER_PROFILE.major,
          classYear:
            profile?.college?.academicYear ?? CURRENT_USER_PROFILE.classYear,
        },
        content: input.content,
        locationTag: input.locationTag?.trim() || "Student Lounge",
        mood: input.mood,
        tags: ["CampusPulse", input.mood.replace(/\s+/g, "")],
        likesCount: 1,
        commentsCount: 0,
        repostsCount: 0,
        isLiked: true,
        isBookmarked: false,
        createdAtLabel: "Just now",
        feedCategory: input.mood === "Event" ? "events" : "for-you",
      };

      setPosts((prev) => [newPost, ...prev]);
    },
    [profile],
  );

  const value = React.useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      activeFeedTab,
      setActiveFeedTab,
      activeSocialTab,
      setActiveSocialTab,
      isCreatePostOpen,
      setCreatePostOpen,
      feedRevision,
      bumpFeedRevision,
      posts,
      toggleLikePost,
      toggleBookmarkPost,
      addPrototypePost,
    }),
    [
      searchQuery,
      activeFeedTab,
      activeSocialTab,
      isCreatePostOpen,
      feedRevision,
      bumpFeedRevision,
      posts,
      toggleLikePost,
      toggleBookmarkPost,
      addPrototypePost,
    ],
  );

  return (
    <StudentUIContext.Provider value={value}>
      {children}
    </StudentUIContext.Provider>
  );
}

export function useStudentUI(): StudentUIState {
  const context = React.useContext(StudentUIContext);
  if (!context) {
    throw new Error("useStudentUI must be used within a StudentUIProvider");
  }
  return context;
}

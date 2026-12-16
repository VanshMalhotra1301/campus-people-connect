"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Repeat2,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utilities/cn";
import { formatCompactCount } from "@/lib/utilities/formatters";
import type { Post } from "@/types";

interface PostCardProps {
  post: Post;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
}

export function PostCard({
  post,
  onToggleLike,
  onToggleBookmark,
}: PostCardProps) {
  const { toast } = useToast();

  return (
    <Card className="overflow-hidden p-5 transition-colors hover:border-[var(--border-default)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            src={post.author.avatarUrl}
            alt={post.author.name}
            initials={post.author.initials}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/profile/${post.author.handle}`}
                className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-rose)]"
              >
                {post.author.name}
              </Link>
              <span className="text-xs text-[var(--text-muted)]">
                @{post.author.handle} • {post.createdAtLabel}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>
                {post.author.major} • {post.author.classYear}
              </span>
              {post.locationTag ? (
                <span className="inline-flex items-center gap-1 text-[var(--accent-coral)]">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {post.locationTag}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <Badge variant="violet" className="shrink-0">
          {post.mood}
        </Badge>
      </div>

      {/* Body */}
      <p className="mt-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
        {post.content}
      </p>

      {/* Optional Media */}
      {post.media ? (
        <div className="relative mt-4 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <Image
            src={post.media.url}
            alt={post.media.alt}
            fill
            sizes="(max-width: 768px) 100vw, 680px"
            className="object-cover"
          />
        </div>
      ) : null}

      {/* Tags */}
      {post.tags.length > 0 ? (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      {/* Interactive Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center gap-1 sm:gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => onToggleLike(post.id)}
            aria-pressed={post.isLiked}
            aria-label={post.isLiked ? "Unlike post" : "Like post"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]",
              post.isLiked
                ? "bg-[var(--accent-rose)]/14 text-[var(--accent-rose)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
            )}
          >
            <Heart
              className={cn("h-4 w-4", post.isLiked && "fill-current")}
              aria-hidden="true"
            />
            <span>{formatCompactCount(post.likesCount)}</span>
          </motion.button>

          <button
            type="button"
            onClick={() =>
              toast({
                title: "Replies preview",
                description:
                  "Threaded campus comments will connect to Supabase in Phase 2.",
              })
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{formatCompactCount(post.commentsCount)}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              toast({
                title: "Echoed to preview",
                description: "Repost counts update live once backend sync lands.",
              })
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Repeat2 className="h-4 w-4" aria-hidden="true" />
            <span>{formatCompactCount(post.repostsCount)}</span>
          </button>
        </div>

        <button
          type="button"
          aria-pressed={post.isBookmarked}
          aria-label={post.isBookmarked ? "Remove bookmark" : "Save post"}
          onClick={() => {
            onToggleBookmark(post.id);
            toast({
              title: post.isBookmarked
                ? "Removed from saved"
                : "Saved to bookmarks",
              description: "Prototype local bookmark updated.",
            });
          }}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors",
            post.isBookmarked
              ? "bg-[var(--accent-violet)]/15 text-[var(--accent-violet)]"
              : "text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
          )}
        >
          <Bookmark
            className={cn("h-4 w-4", post.isBookmarked && "fill-current")}
            aria-hidden="true"
          />
        </button>
      </div>
    </Card>
  );
}

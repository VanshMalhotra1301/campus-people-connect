"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BarChart3,
  Hash,
  MapPin,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getActiveBackendMode } from "@/lib/config/env";
import { cn } from "@/lib/utilities/cn";
import { createPostSchema, type CreatePostInput } from "@/lib/validation/post";
import { CURRENT_USER_PROFILE } from "@/mock-data";
import { useAuth } from "@/providers/auth-provider";
import { socialFeedService } from "@/services/feed/feed.service";
import { useStudentUI } from "@/stores/student-ui.store";
import type { PostMood, PostVisibility } from "@/types";

const MOODS: PostMood[] = [
  "Campus Life",
  "Coffee & Study",
  "Late Night",
  "Music",
  "Event",
];

const QUICK_POST_EMOJIS = ["✨", "💫", "☕", "🌙", "🎧", "💜", "🔥", "🌸"];

export function CreatePostModal() {
  const { profile, session } = useAuth();
  const {
    isCreatePostOpen,
    setCreatePostOpen,
    addPrototypePost,
    bumpFeedRevision,
  } = useStudentUI();
  const { toast } = useToast();

  const [visibility, setVisibility] = React.useState<PostVisibility>("public");
  const [hashtags, setHashtags] = React.useState<string[]>([]);
  const [hashtagDraft, setHashtagDraft] = React.useState("");
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [showPollBuilder, setShowPollBuilder] = React.useState(false);
  const [pollQuestion, setPollQuestion] = React.useState("");
  const [pollOptions, setPollOptions] = React.useState(["", ""]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePostInput>({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      content: "",
      mood: "Campus Life",
      locationTag: "",
    },
  });

  const selectedMood = useWatch({ control, name: "mood" });
  const contentValue = useWatch({ control, name: "content" }) ?? "";

  const appendEmoji = (emoji: string) => {
    setValue("content", `${contentValue}${emoji}`.slice(0, 400), {
      shouldDirty: true,
    });
  };

  const addHashtag = () => {
    const clean = hashtagDraft
      .replace(/^#/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    if (!clean) return;
    if (!hashtags.includes(clean)) {
      setHashtags((prev) => [...prev, clean]);
    }
    setHashtagDraft("");
  };

  const resetAll = () => {
    reset();
    setHashtags([]);
    setHashtagDraft("");
    setVisibility("public");
    setShowPollBuilder(false);
    setPollQuestion("");
    setPollOptions(["", ""]);
    setSubmitError(null);
  };

  const onSubmit = async (values: CreatePostInput) => {
    setSubmitError(null);

    if (getActiveBackendMode() !== "supabase" || !session) {
      addPrototypePost(values);
      resetAll();
      setCreatePostOpen(false);
      toast({
        title: "Posted to demo feed",
        description: "Switch BACKEND_MODE=supabase for live database persistence.",
        tone: "romance",
      });
      return;
    }

    try {
      const inlineTags = Array.from(
        values.content.matchAll(/#([a-zA-Z0-9_]+)/g),
        (m) => m[1]?.toLowerCase() ?? "",
      ).filter(Boolean);

      const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
      const pollPayload =
        showPollBuilder &&
        pollQuestion.trim().length >= 3 &&
        cleanPollOptions.length >= 2
          ? { question: pollQuestion.trim(), options: cleanPollOptions }
          : undefined;

      await socialFeedService.createPost({
        userId: session.userId,
        content: values.content,
        mood: values.mood,
        locationTag: values.locationTag,
        visibility,
        hashtags: [...hashtags, ...inlineTags],
        uploadedMedia: [],
        poll: pollPayload,
      });

      resetAll();
      setCreatePostOpen(false);
      bumpFeedRevision();
      toast({
        title: "Post published!",
        description: "Live on your text-first VYBE feed.",
        tone: "romance",
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to publish post.",
      );
    }
  };

  return (
    <Dialog open={isCreatePostOpen} onOpenChange={setCreatePostOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg vybe-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            Create Post
          </DialogTitle>
          <DialogDescription>
            Share a text update, emoji, @mention, #hashtag, or campus poll.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="flex items-center gap-3">
              <Avatar
                src={profile?.avatarUrl ?? CURRENT_USER_PROFILE.avatarUrl}
                alt={profile?.displayName ?? CURRENT_USER_PROFILE.name}
                initials={profile?.initials ?? CURRENT_USER_PROFILE.initials}
                size="md"
              />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {profile?.displayName ?? CURRENT_USER_PROFILE.name}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  @{profile?.username ?? CURRENT_USER_PROFILE.handle}
                </p>
              </div>
            </div>

            <select
              aria-label="Post visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as PostVisibility)}
              className="h-8 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="public">Public</option>
              <option value="connections">Connections</option>
              <option value="private">Private</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="post-content">Caption</Label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {contentValue.length}/400
              </span>
            </div>
            <Textarea
              id="post-content"
              placeholder="What's happening? Use #hashtags or @mentions..."
              hasError={Boolean(errors.content)}
              {...register("content")}
            />
            {errors.content ? (
              <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
                {errors.content.message}
              </p>
            ) : null}
          </div>

          {/* Mood */}
          <div className="space-y-2">
            <Label>Mood</Label>
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((mood) => {
                const active = selectedMood === mood;
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setValue("mood", mood)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all",
                      active
                        ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & Hashtags */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="post-location">Spot (Optional)</Label>
              <Input
                id="post-location"
                placeholder="e.g., Mercer Terrace"
                startIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                {...register("locationTag")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-hashtag">Add Hashtag</Label>
              <div className="flex gap-1.5">
                <Input
                  id="post-hashtag"
                  value={hashtagDraft}
                  onChange={(e) => setHashtagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addHashtag();
                    }
                  }}
                  placeholder="vinylnight"
                  startIcon={<Hash className="h-4 w-4" aria-hidden="true" />}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={addHashtag}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>

          {hashtags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {hashtags.map((tag) => (
                <Badge key={tag} variant="romantic" className="gap-1">
                  #{tag}
                  <button
                    type="button"
                    aria-label={`Remove hashtag ${tag}`}
                    onClick={() =>
                      setHashtags((prev) => prev.filter((t) => t !== tag))
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : null}

          {/* Text-First Emoji Quick-Bar & Poll Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_POST_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => appendEmoji(emoji)}
                  aria-label={`Insert ${emoji}`}
                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-sm hover:border-[var(--border-romantic)]"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant={showPollBuilder ? "romantic" : "ghost"}
              size="sm"
              onClick={() => setShowPollBuilder((prev) => !prev)}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              {showPollBuilder ? "Remove Poll" : "Attach Poll"}
            </Button>
          </div>

          {/* Optional Poll Builder */}
          {showPollBuilder ? (
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-surface)]/70 p-3.5">
              <Label htmlFor="poll-q">Poll Question</Label>
              <Input
                id="poll-q"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Ask a question..."
              />
              <div className="space-y-2">
                {pollOptions.map((opt, idx) => (
                  <Input
                    key={idx}
                    value={opt}
                    onChange={(e) =>
                      setPollOptions((prev) =>
                        prev.map((o, i) => (i === idx ? e.target.value : o)),
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                  />
                ))}
                {pollOptions.length < 4 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPollOptions((prev) => [...prev, ""])}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Option
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {submitError ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-2 text-xs text-[var(--status-danger)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCreatePostOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Publish Post
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

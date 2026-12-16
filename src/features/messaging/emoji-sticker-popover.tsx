"use client";

import * as React from "react";
import { Smile, Sticker } from "lucide-react";
import { StickerPickerGrid } from "@/components/messaging/vybe-stickers";
import { EMOJI_CATEGORIES } from "@/config/emojis";
import { cn } from "@/lib/utilities/cn";

interface EmojiStickerPopoverProps {
  onSelectEmoji: (emoji: string) => void;
  onSelectSticker: (stickerToken: string) => void;
  onClose: () => void;
}

export function EmojiStickerPopover({
  onSelectEmoji,
  onSelectSticker,
  onClose,
}: EmojiStickerPopoverProps) {
  const [tab, setTab] = React.useState<"emojis" | "stickers">("emojis");
  const [categoryId, setCategoryId] = React.useState<
    (typeof EMOJI_CATEGORIES)[number]["id"]
  >("smileys");

  const activeCategory =
    EMOJI_CATEGORIES.find((c) => c.id === categoryId) ?? EMOJI_CATEGORIES[0]!;

  return (
    <div
      role="dialog"
      aria-label="Emoji and sticker picker"
      className="rounded-3xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] p-3.5 shadow-2xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("emojis")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold",
              tab === "emojis"
                ? "bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            <Smile className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Emojis</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("stickers")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold",
              tab === "stickers"
                ? "bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            <Sticker className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SVG Stickers</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          Close
        </button>
      </div>

      {tab === "emojis" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 vybe-scroll">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium",
                  categoryId === cat.id
                    ? "border-[var(--border-romantic)] bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto vybe-scroll">
            {activeCategory.emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSelectEmoji(emoji)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-lg transition-transform hover:scale-110 hover:bg-[var(--bg-surface)]"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-h-60 overflow-y-auto pr-1 vybe-scroll">
          <StickerPickerGrid
            onSelect={(token) => {
              onSelectSticker(token);
              onClose();
            }}
          />
        </div>
      )}
    </div>
  );
}

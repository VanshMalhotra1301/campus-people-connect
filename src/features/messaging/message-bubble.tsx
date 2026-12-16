"use client";

import * as React from "react";
import {
  Check,
  CheckCheck,
  Copy,
  Flag,
  Pencil,
  Reply,
  RotateCcw,
  SmilePlus,
  Trash2,
} from "lucide-react";
import { StickerMessageCard } from "@/components/messaging/vybe-stickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUICK_MESSAGE_REACTIONS } from "@/config/emojis";
import { cn } from "@/lib/utilities/cn";
import type { ChatMessageItem } from "@/types";

interface MessageBubbleProps {
  message: ChatMessageItem;
  isMine: boolean;
  isSeenByPartner: boolean;
  partnerDisplayName: string;
  onReply: (msg: ChatMessageItem) => void;
  onCopy: (content: string) => void;
  onToggleReaction: (messageId: string, reaction: string) => void;
  onEditSave: (messageId: string, nextContent: string) => Promise<void>;
  onDelete: (messageId: string) => Promise<void>;
  onReport: (msg: ChatMessageItem) => void;
  onRetryFailed?: (msg: ChatMessageItem) => void;
}

export function MessageBubble({
  message,
  isMine,
  isSeenByPartner,
  partnerDisplayName,
  onReply,
  onCopy,
  onToggleReaction,
  onEditSave,
  onDelete,
  onReport,
  onRetryFailed,
}: MessageBubbleProps) {
  const [reactionMenuOpen, setReactionMenuOpen] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [editDraft, setEditDraft] = React.useState(message.content);
  const [customEmoji, setCustomEmoji] = React.useState("");

  if (message.messageType === "system") {
    return (
      <div className="my-2 flex justify-center">
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3.5 py-1 text-center text-[11px] text-[var(--text-muted)]">
          {message.content}
        </span>
      </div>
    );
  }

  const isUnsent = Boolean(message.deletedAt);
  const timeLabel = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft.trim()) return;
    await onEditSave(message.id, editDraft.trim());
    setEditing(false);
  };

  return (
    <div
      className={cn(
        "group flex flex-col gap-1",
        isMine ? "items-end" : "items-start",
      )}
    >
      {message.replySnippet ? (
        <div
          className={cn(
            "max-w-[78%] truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-3 py-1 text-[11px] text-[var(--text-muted)]",
          )}
        >
          Replying to: {message.replySnippet}
        </div>
      ) : null}

      <div
        className={cn(
          "relative max-w-[85%] sm:max-w-[72%]",
          isMine ? "items-end" : "items-start",
        )}
      >
        {isUnsent ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-3.5 py-2 text-xs italic text-[var(--text-muted)]">
            Message unsent
          </div>
        ) : editing ? (
          <form
            onSubmit={handleSaveEdit}
            className="flex flex-col gap-2 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] p-2.5"
          >
            <Input
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              maxLength={4000}
              className="h-9 text-xs"
            />
            <div className="flex justify-end gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(false);
                  setEditDraft(message.content);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save
              </Button>
            </div>
          </form>
        ) : message.messageType === "sticker" ? (
          <StickerMessageCard token={message.content} />
        ) : (
          <div
            className={cn(
              "rounded-3xl px-4 py-2.5 text-sm leading-relaxed shadow-sm",
              isMine
                ? "rounded-br-md bg-gradient-to-br from-[var(--accent-rose)] to-[var(--accent-violet)] text-white"
                : "rounded-bl-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]",
            )}
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        )}

        {/* Reactions */}
        {!isUnsent && message.reactions.length > 0 ? (
          <div
            className={cn(
              "mt-1 flex flex-wrap gap-1",
              isMine ? "justify-end" : "justify-start",
            )}
          >
            {message.reactions.map((rx) => (
              <button
                key={rx.reaction}
                type="button"
                onClick={() => onToggleReaction(message.id, rx.reaction)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
                  rx.viewerReacted
                    ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                )}
              >
                <span>{rx.reaction}</span>
                {rx.count > 1 ? <span>{rx.count}</span> : null}
              </button>
            ))}
          </div>
        ) : null}

        {/* Action Toolbar (visible on hover / focus) */}
        {!isUnsent && message.optimisticState !== "sending" ? (
          <div
            className={cn(
              "mt-1 flex flex-wrap items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
              isMine ? "justify-end" : "justify-start",
            )}
          >
            <button
              type="button"
              title="React"
              aria-label="React to message"
              onClick={() => setReactionMenuOpen((prev) => !prev)}
              className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Reply"
              aria-label="Reply to message"
              onClick={() => onReply(message)}
              className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <Reply className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {message.messageType === "text" ? (
              <button
                type="button"
                title="Copy text"
                aria-label="Copy message"
                onClick={() => onCopy(message.content)}
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {isMine && message.messageType === "text" ? (
              <button
                type="button"
                title="Edit message"
                aria-label="Edit message"
                onClick={() => {
                  setEditDraft(message.content);
                  setEditing(true);
                }}
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {isMine ? (
              <button
                type="button"
                title="Unsend message"
                aria-label="Delete message"
                onClick={() => void onDelete(message.id)}
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                title={`Report ${partnerDisplayName}'s message`}
                aria-label="Report message"
                onClick={() => onReport(message)}
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-rose)]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : null}

        {reactionMenuOpen ? (
          <div className="mt-1 flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-romantic)] bg-[var(--bg-elevated)] p-1.5 shadow-lg">
            {QUICK_MESSAGE_REACTIONS.map((rx) => (
              <button
                key={rx.emoji}
                type="button"
                aria-label={rx.label}
                onClick={() => {
                  onToggleReaction(message.id, rx.emoji);
                  setReactionMenuOpen(false);
                }}
                className="cursor-pointer rounded-xl px-1.5 py-0.5 text-base hover:bg-[var(--bg-surface)]"
              >
                {rx.emoji}
              </button>
            ))}
            <input
              type="text"
              value={customEmoji}
              onChange={(e) => setCustomEmoji(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customEmoji.trim()) {
                  e.preventDefault();
                  onToggleReaction(message.id, customEmoji.trim().slice(0, 6));
                  setCustomEmoji("");
                  setReactionMenuOpen(false);
                }
              }}
              maxLength={6}
              placeholder="+"
              aria-label="Custom emoji reaction"
              className="h-7 w-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 text-center text-xs text-[var(--text-primary)]"
            />
          </div>
        ) : null}
      </div>

      {/* Metadata: timestamp, edited, delivery/seen */}
      <div className="flex items-center gap-1.5 px-1 text-[10px] text-[var(--text-muted)]">
        <span>{timeLabel}</span>
        {message.editedAt && !isUnsent ? <span>• edited</span> : null}
        {isMine ? (
          message.optimisticState === "failed" ? (
            <button
              type="button"
              onClick={() => onRetryFailed?.(message)}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-red-300 hover:underline"
            >
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              Failed • Retry
            </button>
          ) : message.optimisticState === "sending" ? (
            <span>• Sending...</span>
          ) : isSeenByPartner ? (
            <span className="inline-flex items-center gap-0.5 text-[var(--accent-rose)]">
              <CheckCheck className="h-3 w-3" aria-hidden="true" />
              Seen
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5">
              <Check className="h-3 w-3" aria-hidden="true" />
              Delivered
            </span>
          )
        ) : null}
      </div>
    </div>
  );
}

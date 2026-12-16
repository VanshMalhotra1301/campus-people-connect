"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utilities/cn";

export interface VybeStickerDefinition {
  id: string;
  token: string;
  label: string;
  caption: string;
  bgGradient: string;
}

export const BUNDLED_VYBE_STICKERS: VybeStickerDefinition[] = [
  {
    id: "pink-heart",
    token: "sticker:pink-heart",
    label: "Pink Heart",
    caption: "Pure vybe",
    bgGradient: "linear-gradient(135deg, rgba(244,114,182,0.22), rgba(190,24,93,0.32))",
  },
  {
    id: "broken-heart",
    token: "sticker:broken-heart",
    label: "Broken Heart",
    caption: "Dramatic sigh",
    bgGradient: "linear-gradient(135deg, rgba(136,19,55,0.35), rgba(30,27,75,0.45))",
  },
  {
    id: "love-letter",
    token: "sticker:love-letter",
    label: "Love Letter",
    caption: "For you",
    bgGradient: "linear-gradient(135deg, rgba(251,113,133,0.25), rgba(124,58,237,0.28))",
  },
  {
    id: "coffee-cup",
    token: "sticker:coffee-cup",
    label: "Coffee Date?",
    caption: "Warm brew",
    bgGradient: "linear-gradient(135deg, rgba(180,83,9,0.28), rgba(107,33,168,0.28))",
  },
  {
    id: "cute-rose",
    token: "sticker:cute-rose",
    label: "Cute Rose",
    caption: "A rose for you",
    bgGradient: "linear-gradient(135deg, rgba(225,29,72,0.26), rgba(136,19,55,0.36))",
  },
  {
    id: "sparkles",
    token: "sticker:sparkles",
    label: "Sparkles",
    caption: "Main character energy",
    bgGradient: "linear-gradient(135deg, rgba(167,139,250,0.26), rgba(244,114,182,0.26))",
  },
  {
    id: "happy-face",
    token: "sticker:happy-face",
    label: "Happy Vibe",
    caption: "So good!",
    bgGradient: "linear-gradient(135deg, rgba(250,204,21,0.2), rgba(244,114,182,0.24))",
  },
  {
    id: "blushing-face",
    token: "sticker:blushing-face",
    label: "Blushing",
    caption: "You got me",
    bgGradient: "linear-gradient(135deg, rgba(244,114,182,0.28), rgba(168,85,247,0.28))",
  },
  {
    id: "star",
    token: "sticker:star",
    label: "Night Star",
    caption: "Shining bright",
    bgGradient: "linear-gradient(135deg, rgba(139,92,246,0.3), rgba(30,27,75,0.45))",
  },
  {
    id: "midnight-note",
    token: "sticker:midnight-note",
    label: "Midnight Crush",
    caption: "Texting you late",
    bgGradient: "linear-gradient(135deg, rgba(88,28,135,0.45), rgba(190,24,93,0.35))",
  },
];

function StickerSvgArtwork({ id }: { id: string }) {
  switch (id) {
    case "pink-heart":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <defs>
            <linearGradient id="st-ph" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
          </defs>
          <path
            d="M40 68S13 50 13 30.5C13 20.8 20.6 13 30 13c5.3 0 9.1 2.7 10 5.6C40.9 15.7 44.7 13 50 13c9.4 0 17 7.8 17 17.5C67 50 40 68 40 68z"
            fill="url(#st-ph)"
          />
          <circle cx="27" cy="26" r="3" fill="#fff" fillOpacity="0.65" />
          <path d="M58 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fbcfe8" />
        </svg>
      );
    case "broken-heart":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path
            d="M40 67L14 44c-6-6-6-18 2-25 6-5 15-4 21 2l3 3 3-3c6-6 15-7 21-2 8 7 8 19 2 25L40 67z"
            fill="#e11d48"
          />
          <path
            d="M41 21l-5 12 7 7-6 13"
            stroke="#1e1b4b"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
    case "love-letter":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <rect x="12" y="22" width="56" height="38" rx="8" fill="#fdf2f8" />
          <path d="M14 24l26 20 26-20" stroke="#db2777" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path
            d="M40 49s-8-5.5-8-10.5c0-2.8 2.2-5 5-5 1.5 0 2.7.7 3 1.8.3-1.1 1.5-1.8 3-1.8 2.8 0 5 2.2 5 5C48 43.5 40 49 40 49z"
            fill="#e11d48"
          />
        </svg>
      );
    case "coffee-cup":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path d="M26 20c0-4 3-6 3-10M40 20c0-4 3-6 3-10M54 20c0-4 3-6 3-10" stroke="#f9a8d4" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M18 30h38v22a16 16 0 01-16 16h-6a16 16 0 01-16-16V30z" fill="#f5d0fe" />
          <path d="M56 35h6a7 7 0 010 14h-6" stroke="#f5d0fe" strokeWidth="4" fill="none" />
          <ellipse cx="37" cy="30" rx="19" ry="4" fill="#831843" />
        </svg>
      );
    case "cute-rose":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path d="M40 42v26" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 56c-8 0-12-5-12-10 7 0 12 4 12 10zM40 52c8 0 12-5 12-10-7 0-12 4-12 10z" fill="#10b981" />
          <circle cx="40" cy="27" r="14" fill="#e11d48" />
          <path d="M33 27c0-5 7-7 11-3 3 3 1 9-4 9-5 0-8-4-7-8" stroke="#fda4af" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "sparkles":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path d="M36 12l5.5 17.5L59 35l-17.5 5.5L36 58l-5.5-17.5L13 35l17.5-5.5L36 12z" fill="#f472b6" />
          <path d="M60 48l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#c4b5fd" />
          <circle cx="20" cy="58" r="4" fill="#fde047" />
        </svg>
      );
    case "happy-face":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill="#fbbf24" />
          <circle cx="31" cy="35" r="3" fill="#451a03" />
          <circle cx="49" cy="35" r="3" fill="#451a03" />
          <path d="M29 45c3 7 19 7 22 0" stroke="#451a03" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "blushing-face":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill="#fbcfe8" />
          <ellipse cx="26" cy="44" rx="4.5" ry="2.5" fill="#fb7185" fillOpacity="0.6" />
          <ellipse cx="54" cy="44" rx="4.5" ry="2.5" fill="#fb7185" fillOpacity="0.6" />
          <path d="M28 35c1.5-2 4.5-2 6 0M46 35c1.5-2 4.5-2 6 0" stroke="#831843" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M34 46c3 3 9 3 12 0" stroke="#831843" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path
            d="M40 12l8 18 19 2.2-14.2 13 3.8 19L40 54.6 23.4 64.2l3.8-19L13 32.2 32 30l8-18z"
            fill="#e9d5ff"
            stroke="#a855f7"
            strokeWidth="2.5"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
          <path
            d="M47 16c-12 1.8-21 12.2-20 24.4 1 11.8 11 21 22.8 20.6-5 4.2-11.8 6.5-19 5.6-13.5-1.5-23.3-13.6-21.8-27.1 1.5-13.3 13.5-23 27-21.5 3.8.4 7.5 1.3 11 2.7z"
            fill="#c4b5fd"
          />
          <path d="M56 34s-6-4-6-7.5c0-2 1.6-3.5 3.6-3.5 1 0 1.9.5 2.4 1.3.5-.8 1.4-1.3 2.4-1.3 2 0 3.6 1.5 3.6 3.5 0 3.5-6 7.5-6 7.5z" fill="#f472b6" />
        </svg>
      );
  }
}

export function findStickerByToken(token: string): VybeStickerDefinition {
  const cleanId = token.replace(/^sticker:/, "");
  return (
    BUNDLED_VYBE_STICKERS.find((s) => s.id === cleanId) ??
    BUNDLED_VYBE_STICKERS[0]!
  );
}

export function StickerMessageCard({
  token,
  className,
}: {
  token: string;
  className?: string;
}) {
  const def = findStickerByToken(token);
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
      style={{ backgroundImage: def.bgGradient }}
      aria-label={`Sticker: ${def.label}`}
      className={cn(
        "inline-flex flex-col items-center gap-1.5 rounded-3xl border border-[var(--border-romantic)] px-5 py-3.5 text-center shadow-md",
        className,
      )}
    >
      <StickerSvgArtwork id={def.id} />
      <span className="text-[11px] font-semibold tracking-wide text-[var(--text-primary)]">
        {def.caption}
      </span>
    </motion.div>
  );
}

export function StickerPickerGrid({
  onSelect,
}: {
  onSelect: (stickerToken: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {BUNDLED_VYBE_STICKERS.map((sticker) => (
        <button
          key={sticker.id}
          type="button"
          onClick={() => onSelect(sticker.token)}
          style={{ backgroundImage: sticker.bgGradient }}
          className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-[var(--border-subtle)] p-2.5 text-center transition-transform hover:scale-[1.03] hover:border-[var(--border-romantic)]"
        >
          <StickerSvgArtwork id={sticker.id} />
          <span className="text-[11px] font-semibold text-[var(--text-primary)]">
            {sticker.label}
          </span>
        </button>
      ))}
    </div>
  );
}

"use client";

import * as React from "react";
import { Palette, Sparkles } from "lucide-react";
import { VybeAvatarArtwork } from "@/components/branding/vybe-avatar";
import {
  AVATAR_PALETTES,
  AVATAR_STYLES,
  encodeVybeAvatarToken,
  parseVybeAvatarToken,
  type AvatarPaletteOption,
  type AvatarStyleOption,
} from "@/config/avatars";
import { cn } from "@/lib/utilities/cn";
import { getInitials } from "@/lib/utilities/formatters";

interface AvatarStyleSelectorProps {
  currentAvatarToken?: string | null;
  displayName: string;
  onSelect: (token: string) => void;
}

export function AvatarStyleSelector({
  currentAvatarToken,
  displayName,
  onSelect,
}: AvatarStyleSelectorProps) {
  const initials = getInitials(displayName || "VYBE Member");
  const parsed = parseVybeAvatarToken(currentAvatarToken, displayName || "vybe");
  const activeStyle = parsed.style;
  const activePalette = parsed.palette;

  const chooseStyle = (style: AvatarStyleOption["id"]) => {
    onSelect(encodeVybeAvatarToken(style, activePalette));
  };

  const choosePalette = (palette: AvatarPaletteOption["id"]) => {
    onSelect(encodeVybeAvatarToken(activeStyle, palette));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl border-2 border-[var(--border-romantic)] shadow-[var(--glow-rose)] text-2xl">
          <VybeAvatarArtwork
            token={encodeVybeAvatarToken(activeStyle, activePalette)}
            initials={initials}
            seed={displayName}
          />
        </div>
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
            <Sparkles
              className="h-4 w-4 text-[var(--accent-rose)]"
              aria-hidden="true"
            />
            <span>Custom SVG Avatar &amp; Gradient Aura</span>
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            VYBE uses lightweight bundled vector emblems and gradients — zero
            cloud image uploads needed.
          </p>
        </div>
      </div>

      {/* Style picker */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Emblem Style
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AVATAR_STYLES.map((styleOpt) => {
            const selected = activeStyle === styleOpt.id;
            return (
              <button
                key={styleOpt.id}
                type="button"
                onClick={() => chooseStyle(styleOpt.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-2xl border p-2 text-left transition-all",
                  selected
                    ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/75 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-romantic)]",
                )}
              >
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-xl text-[10px]">
                  <VybeAvatarArtwork
                    token={encodeVybeAvatarToken(styleOpt.id, activePalette)}
                    initials={initials}
                    seed={displayName}
                  />
                </span>
                <span className="min-w-0 truncate text-xs font-medium">
                  {styleOpt.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color palette picker */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Gradient Palette</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {AVATAR_PALETTES.map((pal) => {
            const selected = activePalette === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => choosePalette(pal.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  selected
                    ? "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)] text-[var(--accent-rose)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundImage: pal.gradientCss }}
                  className="h-3.5 w-3.5 rounded-full border border-white/25"
                />
                <span>{pal.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

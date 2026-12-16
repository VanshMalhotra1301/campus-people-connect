import * as React from "react";
import { parseVybeAvatarToken } from "@/config/avatars";
import { cn } from "@/lib/utilities/cn";

interface VybeAvatarArtworkProps {
  token?: string | null;
  initials: string;
  seed?: string;
  className?: string;
  showInitials?: boolean;
}

export function VybeAvatarArtwork({
  token,
  initials,
  seed = "vybe",
  className,
  showInitials = true,
}: VybeAvatarArtworkProps) {
  const { style, paletteConfig } = parseVybeAvatarToken(token, seed || initials);

  return (
    <div
      style={{ backgroundImage: paletteConfig.gradientCss }}
      className={cn(
        "relative flex h-full w-full select-none items-center justify-center overflow-hidden text-white",
        className,
      )}
    >
      {/* Lightweight locally bundled vector motif */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
      >
        {style === "midnight-moon" && (
          <>
            <path
              d="M38 14c-8.8 1.5-15.2 9.4-14.5 18.6.7 9 8.4 16 17.4 15.8-3.8 3.2-9 5-14.6 4.4-10.3-1.1-17.8-10.4-16.7-20.7 1.1-10.2 10.3-17.6 20.6-16.6 2.8.3 5.5.9 7.8 1.9z"
              fill="currentColor"
            />
            <circle cx="46" cy="20" r="2.2" fill="currentColor" />
          </>
        )}
        {style === "sparkle-bloom" && (
          <>
            <path
              d="M32 8l3.5 11.5L47 23l-11.5 3.5L32 38l-3.5-11.5L17 23l11.5-3.5L32 8z"
              fill="currentColor"
            />
            <circle cx="48" cy="44" r="3" fill="currentColor" />
            <circle cx="16" cy="46" r="2" fill="currentColor" />
          </>
        )}
        {style === "rose-heart" && (
          <path
            d="M32 52S12 39.2 12 24.4C12 17.5 17.4 12 24.2 12c3.8 0 7.1 1.8 7.8 4.6C32.7 13.8 36 12 39.8 12 46.6 12 52 17.5 52 24.4 52 39.2 32 52 32 52z"
            fill="currentColor"
          />
        )}
        {style === "violet-wave" && (
          <>
            <path
              d="M6 36c8-10 18-10 26 0s18 10 26 0"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M6 24c8-10 18-10 26 0s18 10 26 0"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}
        {style === "starlight-orbit" && (
          <>
            <ellipse
              cx="32"
              cy="32"
              rx="24"
              ry="10"
              transform="rotate(-24 32 32)"
              stroke="currentColor"
              strokeWidth="2.8"
            />
            <circle cx="46" cy="18" r="3.2" fill="currentColor" />
          </>
        )}
        {style === "aurora-prism" && (
          <polygon points="32,8 54,48 10,48" stroke="currentColor" strokeWidth="3" fill="currentColor" fillOpacity="0.25" />
        )}
        {style === "velvet-petal" && (
          <>
            <circle cx="24" cy="24" r="11" fill="currentColor" />
            <circle cx="40" cy="24" r="11" fill="currentColor" />
            <circle cx="32" cy="39" r="11" fill="currentColor" />
          </>
        )}
        {style === "monogram" && (
          <circle
            cx="32"
            cy="32"
            r="24"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        )}
      </svg>

      {showInitials ? (
        <span className="relative z-10 font-display font-bold tracking-tight drop-shadow-sm">
          {initials}
        </span>
      ) : null}
    </div>
  );
}

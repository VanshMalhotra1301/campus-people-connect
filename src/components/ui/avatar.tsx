"use client";

import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { VybeAvatarArtwork } from "@/components/branding/vybe-avatar";
import { cn } from "@/lib/utilities/cn";

export interface AvatarProps {
  src?: string | null;
  alt: string;
  initials: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  ring?: "none" | "story" | "seen";
  isOnline?: boolean;
  className?: string;
}

const sizeMap = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-lg",
};

export function Avatar({
  src,
  alt,
  initials,
  size = "md",
  ring = "none",
  isOnline = false,
  className,
}: AvatarProps) {
  const isLocalStaticSvg =
    typeof src === "string" &&
    (src.startsWith("/branding/") || src.startsWith("/icons/"));

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn(
          "inline-flex rounded-full",
          ring === "story" && "vybe-story-ring p-[2.5px]",
          ring === "seen" && "bg-[var(--border-default)] p-[2px]",
        )}
      >
        <AvatarPrimitive.Root
          className={cn(
            "relative flex shrink-0 overflow-hidden rounded-full bg-[var(--bg-surface)]",
            ring !== "none" && "ring-2 ring-[var(--bg-canvas)]",
            sizeMap[size],
          )}
        >
          {isLocalStaticSvg && src ? (
            <AvatarPrimitive.Image
              src={src}
              alt={alt}
              className="aspect-square h-full w-full object-cover"
            />
          ) : (
            <VybeAvatarArtwork
              token={src}
              initials={initials}
              seed={alt || initials}
            />
          )}
        </AvatarPrimitive.Root>
      </span>
      {isOnline ? (
        <span
          aria-label="Online now"
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--status-success)]"
        />
      ) : null}
    </span>
  );
}

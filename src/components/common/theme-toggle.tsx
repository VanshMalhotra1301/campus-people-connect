"use client";

import { Moon, Sparkles, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utilities/cn";
import { useVybeTheme } from "@/providers/theme-provider";

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ showLabel = false, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useVybeTheme();
  const isDark = theme === "midnight-romance";
  const nextLabel = isDark
    ? "Switch to Light Rose theme"
    : "Switch to Midnight Romance theme";

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={nextLabel}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]",
          className,
        )}
      >
        {isDark ? (
          <>
            <Moon className="h-3.5 w-3.5 text-[var(--accent-rose)]" aria-hidden="true" />
            <span>Midnight Romance</span>
          </>
        ) : (
          <>
            <Sun className="h-3.5 w-3.5 text-[var(--accent-rose)]" aria-hidden="true" />
            <span>Light Rose</span>
          </>
        )}
      </button>
    );
  }

  return (
    <Tooltip content={nextLabel}>
      <IconButton
        label={nextLabel}
        variant="subtle"
        onClick={toggleTheme}
        className={className}
      >
        {isDark ? (
          <Sparkles className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--accent-violet)]" aria-hidden="true" />
        )}
      </IconButton>
    </Tooltip>
  );
}

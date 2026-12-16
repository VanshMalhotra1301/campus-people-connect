import Link from "next/link";
import { cn } from "@/lib/utilities/cn";

interface VybeMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const markSizes = {
  sm: "h-8 w-8 rounded-xl",
  md: "h-9 w-9 rounded-xl",
  lg: "h-11 w-11 rounded-2xl",
};

export function VybeMark({ size = "md", className }: VybeMarkProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center vybe-brand-gradient shadow-[var(--glow-rose)]",
        markSizes[size],
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className="h-[58%] w-[58%] text-white"
      >
        <path
          d="M8.5 10.5L18 27.5L27.5 10.5"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27.8 6.5C28.3 8.1 29.2 9 30.8 9.5C29.2 10 28.3 10.9 27.8 12.5C27.3 10.9 26.4 10 24.8 9.5C26.4 9 27.3 8.1 27.8 6.5Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

interface VybeLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export function VybeLogo({
  href = "/",
  size = "md",
  showTagline = false,
  className,
}: VybeLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group", className)}>
      <VybeMark
        size={size}
        className="transition-transform duration-200 group-hover:scale-[1.04]"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-bold tracking-tight text-[var(--text-primary)]",
            size === "sm" && "text-lg",
            size === "md" && "text-xl",
            size === "lg" && "text-2xl",
          )}
        >
          VYBE
        </span>
        {showTagline ? (
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Campus Social
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)] rounded-xl"
    >
      {content}
    </Link>
  );
}

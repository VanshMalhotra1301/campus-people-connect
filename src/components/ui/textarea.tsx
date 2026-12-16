import * as React from "react";
import { cn } from "@/lib/utilities/cn";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[104px] w-full resize-none rounded-xl border bg-[var(--bg-surface)] px-3.5 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors",
          "border-[var(--border-default)] focus-visible:outline-none focus-visible:border-[var(--accent-rose)] focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]/25",
          "disabled:cursor-not-allowed disabled:opacity-50",
          hasError &&
            "border-[var(--status-danger)] focus-visible:border-[var(--status-danger)] focus-visible:ring-[var(--status-danger)]/25",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

import * as React from "react";
import { cn } from "@/lib/utilities/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  startIcon?: React.ReactNode;
  endAdornment?: React.ReactNode;
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, startIcon, endAdornment, hasError, ...props }, ref) => {
    return (
      <div className="relative flex w-full items-center">
        {startIcon ? (
          <span className="pointer-events-none absolute left-3.5 flex items-center text-[var(--text-muted)]">
            {startIcon}
          </span>
        ) : null}
        <input
          type={type}
          ref={ref}
          className={cn(
            "flex h-11 w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors",
            "border-[var(--border-default)] focus-visible:outline-none focus-visible:border-[var(--accent-rose)] focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]/25",
            "disabled:cursor-not-allowed disabled:opacity-50",
            startIcon && "pl-10",
            endAdornment && "pr-11",
            hasError &&
              "border-[var(--status-danger)] focus-visible:border-[var(--status-danger)] focus-visible:ring-[var(--status-danger)]/25",
            className,
          )}
          {...props}
        />
        {endAdornment ? (
          <span className="absolute right-2.5 flex items-center">
            {endAdornment}
          </span>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";

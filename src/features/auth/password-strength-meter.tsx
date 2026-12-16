"use client";

import { Check, Circle } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/security/password";
import { cn } from "@/lib/utilities/cn";

export function PasswordStrengthMeter({ password }: { password: string }) {
  const result = evaluatePasswordStrength(password);
  const barColors = [
    "bg-[var(--border-default)]",
    "bg-rose-500",
    "bg-amber-400",
    "bg-violet-400",
    "bg-emerald-400",
  ];

  const rules = [
    { label: "8+ characters", met: result.checks.minLength },
    { label: "Uppercase letter", met: result.checks.hasUppercase },
    { label: "Number", met: result.checks.hasNumber },
  ];

  return (
    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[var(--text-secondary)]">
          Password strength
        </span>
        <span
          className={cn(
            "font-semibold",
            result.score >= 3
              ? "text-[var(--status-success)]"
              : result.score === 2
                ? "text-amber-400"
                : "text-[var(--accent-rose)]",
          )}
        >
          {result.label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200",
              result.score >= segment
                ? barColors[result.score]
                : "bg-[var(--border-subtle)]",
            )}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
        {rules.map((rule) => (
          <span
            key={rule.label}
            className={cn(
              "inline-flex items-center gap-1 text-[11px]",
              rule.met
                ? "text-[var(--status-success)]"
                : "text-[var(--text-muted)]",
            )}
          >
            {rule.met ? (
              <Check className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Circle className="h-2.5 w-2.5" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

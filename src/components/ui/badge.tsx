import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utilities/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)]",
        romantic:
          "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border border-[var(--border-romantic)]",
        violet:
          "bg-[var(--accent-violet)]/15 text-[var(--accent-lavender)] border border-[var(--accent-violet)]/25",
        coral:
          "bg-[var(--accent-coral)]/15 text-[var(--accent-coral)] border border-[var(--accent-coral)]/25",
        success:
          "bg-emerald-500/15 text-[var(--status-success)] border border-emerald-500/25",
        brand: "vybe-brand-gradient text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}

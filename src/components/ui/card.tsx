import * as React from "react";
import { cn } from "@/lib/utilities/cn";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "elevated" | "romance" | "subtle";
  interactive?: boolean;
}

export function Card({
  className,
  variant = "elevated",
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border transition-all duration-200",
        variant === "elevated" &&
          "bg-[var(--bg-elevated)] border-[var(--border-subtle)] shadow-[var(--shadow-sm)]",
        variant === "romance" &&
          "vybe-card-romance border-[var(--border-romantic)] shadow-[var(--shadow-md)]",
        variant === "subtle" &&
          "bg-[var(--bg-surface)] border-[var(--border-subtle)]",
        interactive &&
          "hover:-translate-y-0.5 hover:border-[var(--border-default)] hover:shadow-[var(--shadow-md)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 p-5 pb-3", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-display text-base font-semibold tracking-tight text-[var(--text-primary)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm text-[var(--text-secondary)]", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-2", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center p-5 pt-2", className)}
      {...props}
    />
  );
}

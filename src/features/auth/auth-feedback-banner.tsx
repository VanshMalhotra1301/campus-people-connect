import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";

interface AuthFeedbackBannerProps {
  type: "success" | "error" | "verification-preview";
  title: string;
  message: string;
  showDashboardLink?: boolean;
}

export function AuthFeedbackBanner({
  type,
  title,
  message,
  showDashboardLink = false,
}: AuthFeedbackBannerProps) {
  const Icon =
    type === "error"
      ? AlertCircle
      : type === "verification-preview"
        ? MailCheck
        : CheckCircle2;

  const palette =
    type === "error"
      ? "border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
      : "border-[var(--border-romantic)] bg-[var(--bg-burgundy-tint)]/80 text-[var(--text-primary)]";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`rounded-2xl border p-4 text-xs leading-relaxed ${palette}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${
            type === "error"
              ? "text-[var(--status-danger)]"
              : "text-[var(--accent-rose)]"
          }`}
          aria-hidden="true"
        />
        <div className="space-y-2">
          <p className="font-semibold">{title}</p>
          <p className="text-[var(--text-secondary)]">{message}</p>
          {showDashboardLink ? (
            <Button variant="primary" size="sm" className="mt-1" asChild>
              <Link href={SITE_CONFIG.routes.home} prefetch={false}>
                Open Student Dashboard Preview
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Root-level global error boundary catching failures inside app/layout.tsx itself.
 * Defines its own <html> and <body> per Next.js 16 global-error conventions.
 */
export default function RootGlobalError({
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <html lang="en" data-theme="midnight-romance">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#0d0710] px-4 text-center text-[#f7eff6]">
        <title>Unexpected Error | VYBE</title>
        <div className="max-w-md rounded-3xl border border-[#321b2d] bg-[#160b1b] p-8 shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            VYBE ran into an unexpected issue
          </h1>
          <p className="mt-2 text-sm text-[#c8afc2]">
            An application error prevented this screen from rendering cleanly. Try
            reloading this view or return to the landing page.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => (retry ? retry() : window.location.reload())}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff4f86] to-[#9b5de5] px-4 text-sm font-semibold text-white transition hover:opacity-95"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-[#44253e] bg-[#211026] px-4 text-sm font-semibold text-[#f7eff6] hover:bg-[#2a1530]"
            >
              Back to VYBE
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}

"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-danger)]/15 text-[var(--status-danger)]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            {this.props.fallbackTitle ?? "Something unexpected happened"}
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Try reloading this section to restore your view.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => this.setState({ hasError: false })}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry section
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

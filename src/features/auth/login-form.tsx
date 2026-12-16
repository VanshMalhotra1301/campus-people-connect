"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AtSign, Sparkles, UserCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import {
  performHardNavigation,
  resolvePostAuthDestination,
} from "@/lib/utilities/auth-redirect";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import {
  DEMO_ACCOUNT_PASSWORD,
  DOCUMENTED_DEMO_CREDENTIALS,
} from "@/mock-data/demo-users";
import { useAuth } from "@/providers/auth-provider";
import { AuthFeedbackBanner } from "./auth-feedback-banner";
import { PasswordField } from "./password-field";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const {
    backendMode,
    isReady,
    isAuthenticated,
    login,
    switchDemoAccount,
    demoAccounts,
  } = useAuth();
  const { toast } = useToast();

  const [formError, setFormError] = React.useState<string | null>(null);
  const [switchingUserId, setSwitchingUserId] = React.useState<string | null>(
    null,
  );
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      rememberSession: true,
    },
  });

  const destination = React.useMemo(
    () => resolvePostAuthDestination(nextPath),
    [nextPath],
  );

  React.useEffect(() => {
    if (
      isReady &&
      isAuthenticated &&
      !isSubmitting &&
      !isRedirecting &&
      !switchingUserId
    ) {
      performHardNavigation(destination, router.replace);
    }
  }, [
    isReady,
    isAuthenticated,
    isSubmitting,
    isRedirecting,
    switchingUserId,
    destination,
    router,
  ]);

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    const result = await login(values);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setIsRedirecting(true);
    toast({
      title: `Welcome back, ${result.data.account.fullName.split(" ")[0]}`,
      description:
        backendMode === "supabase"
          ? "Signed in to your VYBE account."
          : "Demo session active.",
      tone: "romance",
    });
    performHardNavigation(destination, router.replace);
  };

  const handleQuickDemoLogin = async (userId: string) => {
    setSwitchingUserId(userId);
    setFormError(null);
    const result = await switchDemoAccount(userId);
    setSwitchingUserId(null);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setIsRedirecting(true);
    toast({
      title: `Signed in as @${result.data.account.username}`,
      description: "Switched demo session cleanly.",
      tone: "romance",
    });
    performHardNavigation(destination, router.replace);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {nextPath ? (
          <AuthFeedbackBanner
            type="verification-preview"
            title="Sign in to continue"
            message={
              backendMode === "supabase"
                ? "That route is protected. Sign in with your VYBE account to continue."
                : "That route is protected. Sign in with your account or pick a demo profile below."
            }
          />
        ) : null}

        {formError ? (
          <AuthFeedbackBanner
            type="error"
            title="Unable to sign in"
            message={formError}
          />
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="login-identifier">
            {backendMode === "supabase" ? "Email Address" : "Email or Username"}
          </Label>
          <Input
            id="login-identifier"
            type="text"
            autoComplete="username"
            placeholder={
              backendMode === "supabase"
                ? "you@example.com"
                : "nadia.brooks@gmail.com or nadiab"
            }
            hasError={Boolean(errors.identifier)}
            startIcon={<AtSign className="h-4 w-4" aria-hidden="true" />}
            {...register("identifier")}
          />
          {errors.identifier ? (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
              {errors.identifier.message}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex items-center justify-between text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--accent-rose)]"
              {...register("rememberSession")}
            />
            <span>Remember session</span>
          </label>
          <Link
            href={SITE_CONFIG.routes.forgotPassword}
            className="font-semibold text-[var(--accent-rose)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting || isRedirecting}
          className="w-full"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Sign In to VYBE
        </Button>

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          New here?{" "}
          <Link
            href={SITE_CONFIG.routes.signup}
            className="font-semibold text-[var(--accent-rose)] hover:underline"
          >
            Create your account
          </Link>
        </div>
      </form>

      {/* Demo Account Quick Switcher (Demo Mode Only) */}
      {backendMode === "demo" ? (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <UserCheck className="h-4 w-4 text-[var(--accent-rose)]" aria-hidden="true" />
            <span>Demo Accounts (One-Click Test)</span>
          </div>
          <Badge variant="violet">Demo Mode</Badge>
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          Password for all seeded demo users:{" "}
          <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[var(--text-primary)]">
            {DEMO_ACCOUNT_PASSWORD}
          </code>
        </p>

        <div className="mt-3 space-y-2">
          {DOCUMENTED_DEMO_CREDENTIALS.map((cred) => {
            const match = demoAccounts.find(
              (a) => a.username.toLowerCase() === cred.username.toLowerCase(),
            );
            const targetId = match?.userId;

            return (
              <div
                key={cred.username}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar
                    src={match?.avatarUrl}
                    alt={cred.displayName}
                    initials={match?.initials ?? cred.displayName.slice(0, 2)}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {cred.displayName}{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        @{cred.username}
                      </span>
                    </p>
                    <p className="truncate text-[10px] text-[var(--text-muted)]">
                      {cred.email}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!targetId || switchingUserId === targetId}
                  isLoading={switchingUserId === targetId}
                  onClick={() => targetId && handleQuickDemoLogin(targetId)}
                  className="h-7 shrink-0 px-2.5 text-[11px]"
                >
                  Enter
                </Button>
              </div>
            );
          })}
        </div>
      </div>
      ) : null}
    </div>
  );
}

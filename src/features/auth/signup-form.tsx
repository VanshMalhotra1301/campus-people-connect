"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AtSign,
  CheckCircle2,
  Mail,
  Sparkles,
  User,
  XCircle,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SITE_CONFIG } from "@/config/site";
import { useToast } from "@/hooks/use-toast";
import { performHardNavigation } from "@/lib/utilities/auth-redirect";
import { signupSchema, type SignupInput } from "@/lib/validation/auth";
import { useAuth } from "@/providers/auth-provider";
import { AuthFeedbackBanner } from "./auth-feedback-banner";
import { PasswordField } from "./password-field";
import { PasswordStrengthMeter } from "./password-strength-meter";

export function SignupForm() {
  const router = useRouter();
  const {
    backendMode,
    isReady,
    isAuthenticated,
    signup,
    isUsernameAvailable,
    isEmailAvailable,
  } = useAuth();
  const { toast } = useToast();

  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmPendingNotice, setConfirmPendingNotice] = React.useState<
    string | null
  >(null);
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const [usernameStatus, setUsernameStatus] = React.useState<
    "idle" | "available" | "taken"
  >("idle");
  const [emailStatus, setEmailStatus] = React.useState<
    "idle" | "available" | "taken"
  >("idle");

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      ageConfirmed18Plus: false,
      termsAccepted: false,
    },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const usernameValue = useWatch({ control, name: "username" }) ?? "";
  const emailValue = useWatch({ control, name: "email" }) ?? "";

  const isUsernameCheckable = usernameValue.trim().length >= 3;
  const isEmailCheckable =
    emailValue.trim().includes("@") && emailValue.trim().includes(".");

  React.useEffect(() => {
    const clean = usernameValue.trim().toLowerCase();
    if (clean.length < 3) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void isUsernameAvailable(clean).then((available) => {
        if (!cancelled) {
          setUsernameStatus(available ? "available" : "taken");
        }
      });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [usernameValue, isUsernameAvailable]);

  React.useEffect(() => {
    const clean = emailValue.trim().toLowerCase();
    if (!clean.includes("@") || !clean.includes(".")) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void isEmailAvailable(clean).then((available) => {
        if (!cancelled) {
          setEmailStatus(available ? "available" : "taken");
        }
      });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [emailValue, isEmailAvailable]);

  const effectiveUsernameStatus = isUsernameCheckable
    ? usernameStatus
    : "idle";
  const effectiveEmailStatus = isEmailCheckable ? emailStatus : "idle";

  React.useEffect(() => {
    if (isReady && isAuthenticated && !isSubmitting && !isRedirecting) {
      performHardNavigation(SITE_CONFIG.routes.home, router.replace);
    }
  }, [isReady, isAuthenticated, isSubmitting, isRedirecting, router]);

  const onSubmit = async (values: SignupInput) => {
    setFormError(null);
    setConfirmPendingNotice(null);
    const result = await signup(values);
    if (!result.ok) {
      if (result.code === "DUPLICATE_USERNAME") {
        setError("username", { message: result.message });
      } else if (result.code === "DUPLICATE_EMAIL") {
        setError("email", { message: result.message });
      }
      setFormError(result.message);
      return;
    }

    if (result.data.emailConfirmationPending) {
      setConfirmPendingNotice(
        "Your Supabase Auth account was created, and your profile was initialized! However, Supabase Dashboard currently has 'Confirm email' enabled under Authentication -> Providers -> Email. Disable 'Confirm email' in your Supabase Dashboard so signups receive an immediate session without email confirmation.",
      );
      return;
    }

    setIsRedirecting(true);
    toast({
      title: `Welcome to VYBE, ${values.fullName.split(" ")[0]}!`,
      description: "Taking you to your home feed.",
      tone: "romance",
    });
    performHardNavigation(SITE_CONFIG.routes.home, router.replace);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {confirmPendingNotice ? (
        <AuthFeedbackBanner
          type="verification-preview"
          title="Account Created — Disable Dashboard Email Confirmation"
          message={confirmPendingNotice}
        />
      ) : null}

      {formError ? (
        <AuthFeedbackBanner
          type="error"
          title="Could not create account"
          message={formError}
        />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="signup-name">Full Name</Label>
        <Input
          id="signup-name"
          type="text"
          autoComplete="name"
          placeholder="Jordan Taylor"
          hasError={Boolean(errors.fullName)}
          startIcon={<User className="h-4 w-4" aria-hidden="true" />}
          {...register("fullName")}
        />
        {errors.fullName ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.fullName.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="signup-username">Username</Label>
        <Input
          id="signup-username"
          type="text"
          autoComplete="username"
          placeholder="jordant"
          hasError={
            Boolean(errors.username) || effectiveUsernameStatus === "taken"
          }
          startIcon={<AtSign className="h-4 w-4" aria-hidden="true" />}
          endAdornment={
            effectiveUsernameStatus === "available" ? (
              <CheckCircle2
                className="h-4 w-4 text-[var(--status-success)]"
                aria-label="Username available"
              />
            ) : effectiveUsernameStatus === "taken" ? (
              <XCircle
                className="h-4 w-4 text-[var(--status-danger)]"
                aria-label="Username already taken"
              />
            ) : null
          }
          {...register("username")}
        />
        {errors.username ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.username.message}
          </p>
        ) : effectiveUsernameStatus === "taken" ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            This username is already taken.
          </p>
        ) : effectiveUsernameStatus === "available" ? (
          <p className="text-xs text-[var(--status-success)]">
            @{usernameValue.trim().toLowerCase()} is available.
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="signup-email">Email Address</Label>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          placeholder="jordan@gmail.com"
          hasError={Boolean(errors.email) || effectiveEmailStatus === "taken"}
          startIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
          endAdornment={
            backendMode === "demo" && effectiveEmailStatus === "available" ? (
              <CheckCircle2
                className="h-4 w-4 text-[var(--status-success)]"
                aria-label="Email available"
              />
            ) : backendMode === "demo" && effectiveEmailStatus === "taken" ? (
              <XCircle
                className="h-4 w-4 text-[var(--status-danger)]"
                aria-label="Email already registered"
              />
            ) : null
          }
          {...register("email")}
        />
        {errors.email ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.email.message}
          </p>
        ) : backendMode === "demo" && effectiveEmailStatus === "taken" ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            An account with this email already exists.
          </p>
        ) : null}
      </div>

      <PasswordField
        id="signup-password"
        label="Password"
        autoComplete="new-password"
        placeholder="Create a strong password"
        error={errors.password?.message}
        {...register("password")}
      />

      {passwordValue ? <PasswordStrengthMeter password={passwordValue} /> : null}

      <PasswordField
        id="signup-confirm-password"
        label="Confirm Password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-3.5">
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[var(--accent-rose)]"
            {...register("ageConfirmed18Plus")}
          />
          <span>
            I confirm that I am <strong className="text-[var(--text-primary)]">18 years or older</strong> (required for dating opt-in and adult community access).
          </span>
        </label>
        {errors.ageConfirmed18Plus ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.ageConfirmed18Plus.message}
          </p>
        ) : null}

        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[var(--accent-rose)]"
            {...register("termsAccepted")}
          />
          <span>
            I accept VYBE&apos;s community Terms of Service and Privacy Policy.
          </span>
        </label>
        {errors.termsAccepted ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.termsAccepted.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting || isRedirecting}
        className="w-full"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Create Account
      </Button>

      <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
        Already have an account?{" "}
        <Link
          href={SITE_CONFIG.routes.login}
          className="font-semibold text-[var(--accent-rose)] hover:underline"
        >
          Login instead
        </Link>
      </div>
    </form>
  );
}

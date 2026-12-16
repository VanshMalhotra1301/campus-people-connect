"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, AtSign, KeyRound, Mail } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SITE_CONFIG } from "@/config/site";
import {
  forgotPasswordSchema,
  ordinaryEmailSchema,
  type ForgotPasswordInput,
} from "@/lib/validation/auth";
import { useAuth } from "@/providers/auth-provider";
import { AuthFeedbackBanner } from "./auth-feedback-banner";
import { PasswordField } from "./password-field";
import { PasswordStrengthMeter } from "./password-strength-meter";

const supabaseResetSchema = z.object({
  email: ordinaryEmailSchema,
});

export function ForgotPasswordForm() {
  const { backendMode, resetDemoPassword, sendSupabasePasswordReset } =
    useAuth();

  if (backendMode === "supabase") {
    return (
      <SupabaseForgotPasswordForm
        onSendReset={sendSupabasePasswordReset}
      />
    );
  }

  return <DemoForgotPasswordForm onResetDemo={resetDemoPassword} />;
}

function SupabaseForgotPasswordForm({
  onSendReset,
}: {
  onSendReset: (email: string) => Promise<{ ok: boolean; message: string }>;
}) {
  const [status, setStatus] = React.useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(supabaseResetSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: { email: string }) => {
    setStatus(null);
    const res = await onSendReset(values.email);
    if (!res.ok) {
      setStatus({
        type: "error",
        title: "Reset request failed",
        message: res.message,
      });
      return;
    }
    reset();
    setStatus({
      type: "success",
      title: "Password recovery email requested",
      message: res.message,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {status ? (
        <AuthFeedbackBanner
          type={status.type}
          title={status.title}
          message={status.message}
        />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="sb-forgot-email">Account Email</Label>
        <Input
          id="sb-forgot-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          hasError={Boolean(errors.email)}
          startIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
          {...register("email")}
        />
        {errors.email ? (
          <p role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting}
        className="w-full"
      >
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Send Password Reset Link
      </Button>

      <div className="border-t border-[var(--border-subtle)] pt-4 text-center">
        <Link
          href={SITE_CONFIG.routes.login}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-rose)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Login
        </Link>
      </div>
    </form>
  );
}

function DemoForgotPasswordForm({
  onResetDemo,
}: {
  onResetDemo: ReturnType<typeof useAuth>["resetDemoPassword"];
}) {
  const [status, setStatus] = React.useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      identifier: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const newPasswordValue = useWatch({ control, name: "newPassword" }) ?? "";

  const onSubmit = async (values: ForgotPasswordInput) => {
    setStatus(null);
    const result = await onResetDemo(values);
    if (!result.ok) {
      setStatus({
        type: "error",
        title: "Could not reset password",
        message: result.message,
      });
      return;
    }

    reset();
    setStatus({
      type: "success",
      title: "Demo password updated",
      message: `Updated local demo password hash for ${result.data.updatedEmail}. You can sign in now.`,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {status ? (
        <AuthFeedbackBanner
          type={status.type}
          title={status.title}
          message={status.message}
        />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="forgot-identifier">Email or Username</Label>
        <Input
          id="forgot-identifier"
          type="text"
          autoComplete="username"
          placeholder="jordan@gmail.com or jordant"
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
        id="forgot-new-password"
        label="New Password"
        autoComplete="new-password"
        placeholder="Choose a new strong password"
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />

      {newPasswordValue ? (
        <PasswordStrengthMeter password={newPasswordValue} />
      ) : null}

      <PasswordField
        id="forgot-confirm-password"
        label="Confirm New Password"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
        error={errors.confirmNewPassword?.message}
        {...register("confirmNewPassword")}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting}
        className="w-full"
      >
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Update Demo Password
      </Button>

      <div className="border-t border-[var(--border-subtle)] pt-4 text-center">
        <Link
          href={SITE_CONFIG.routes.login}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-rose)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Login
        </Link>
      </div>
    </form>
  );
}

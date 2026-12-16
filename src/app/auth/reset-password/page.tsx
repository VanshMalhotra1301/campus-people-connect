"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";
import { AuthFeedbackBanner } from "@/features/auth/auth-feedback-banner";
import { AuthShell } from "@/features/auth/auth-shell";
import { PasswordField } from "@/features/auth/password-field";
import { PasswordStrengthMeter } from "@/features/auth/password-strength-meter";
import { supabaseAuthRepository } from "@/repositories/auth/supabase-auth.repository";

const schema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = React.useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const pw = useWatch({ control, name: "password" }) ?? "";

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setStatus(null);
    const { error } = await supabaseAuthRepository.updatePassword(values.password);
    if (error) {
      setStatus({
        type: "error",
        title: "Could not update password",
        message: error.message,
      });
      return;
    }
    setStatus({
      type: "success",
      title: "Password updated",
      message: "Redirecting to your VYBE home feed...",
    });
    setTimeout(() => router.push(SITE_CONFIG.routes.home), 1200);
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Enter a new strong password for your VYBE account."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {status ? (
          <AuthFeedbackBanner
            type={status.type}
            title={status.title}
            message={status.message}
          />
        ) : null}

        <PasswordField
          id="reset-pw"
          label="New Password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        {pw ? <PasswordStrengthMeter password={pw} /> : null}

        <PasswordField
          id="reset-pw-confirm"
          label="Confirm Password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          className="w-full"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          Save New Password
        </Button>
      </form>
    </AuthShell>
  );
}

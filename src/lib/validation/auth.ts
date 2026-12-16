import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters.")
  .max(24, "Username must be 24 characters or fewer.")
  .regex(
    /^[a-z0-9][a-z0-9._]*[a-z0-9]$/,
    "Use lowercase letters, numbers, dots, or underscores (no spaces).",
  );

export const ordinaryEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .email("Enter a valid email address.");

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, "Enter your email address or username."),
  password: z
    .string()
    .min(1, "Enter your password."),
  rememberSession: z.boolean(),
});

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name (at least 2 characters).")
      .max(60, "Name must be 60 characters or fewer."),
    username: usernameSchema,
    email: ordinaryEmailSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    ageConfirmed18Plus: z.boolean().refine((val) => val === true, {
      message: "You must confirm that you are 18 or older to join VYBE.",
    }),
    termsAccepted: z.boolean().refine((val) => val === true, {
      message: "Accept the Terms of Service and Privacy Policy to continue.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(2, "Enter your registered email or username."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmNewPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords do not match.",
    path: ["confirmNewPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

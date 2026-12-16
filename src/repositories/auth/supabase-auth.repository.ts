import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type PrivacyRow = Database["public"]["Tables"]["user_privacy_settings"]["Row"];
type PrivateProfileRow = Database["public"]["Tables"]["private_profiles"]["Row"];

export class SupabaseAuthRepository {
  async checkUsernameAvailable(username: string): Promise<boolean> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("is_username_available", {
      candidate_username: username.trim().toLowerCase(),
    });
    if (error) return false;
    return Boolean(data);
  }

  async signUpWithEmail(input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    ageConfirmed18Plus: boolean;
    termsAccepted: boolean;
  }) {
    const supabase = createSupabaseBrowserClient();
    return supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          username: input.username.trim().toLowerCase(),
          age_confirmed_18_plus: input.ageConfirmed18Plus,
          terms_accepted: input.termsAccepted,
        },
      },
    });
  }

  async sendPasswordResetEmail(email: string, redirectTo: string) {
    const supabase = createSupabaseBrowserClient();
    return supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
  }

  async updatePassword(newPassword: string) {
    const supabase = createSupabaseBrowserClient();
    return supabase.auth.updateUser({ password: newPassword });
  }

  async signOut() {
    const supabase = createSupabaseBrowserClient();
    return supabase.auth.signOut();
  }

  async getCurrentAuthUser() {
    const supabase = createSupabaseBrowserClient();
    return supabase.auth.getUser();
  }
}

export type { ProfileRow, PrivacyRow, PrivateProfileRow };
export const supabaseAuthRepository = new SupabaseAuthRepository();

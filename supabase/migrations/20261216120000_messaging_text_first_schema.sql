-- Phase 5 Migration 1: Text-First Cleanup & Real-Time Private Messaging Schema
-- Preserves all Phase 1-4 user accounts, posts, confessions, and matches.
-- Retires Supabase Storage image-upload policies and adds text-only messaging schema.

-- ---------------------------------------------------------------------------
-- 1. Text-First Profile Columns & Storage Upload Policy Retirement
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_theme text NOT NULL DEFAULT 'midnight-romance',
  ADD COLUMN IF NOT EXISTS last_active_at timestamptz NOT NULL DEFAULT now();

-- Disable client-side file upload & overwrite policies on legacy buckets
DROP POLICY IF EXISTS vybe_storage_insert_own_folder ON storage.objects;
DROP POLICY IF EXISTS vybe_storage_update_own_folder ON storage.objects;

-- ---------------------------------------------------------------------------
-- 2. Messaging Privacy & Presence Settings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_messaging_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  allow_message_requests boolean NOT NULL DEFAULT true,
  read_receipts_enabled boolean NOT NULL DEFAULT true,
  show_online_presence boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_messaging_settings_updated_at ON public.user_messaging_settings;
CREATE TRIGGER trg_user_messaging_settings_updated_at
  BEFORE UPDATE ON public.user_messaging_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.user_messaging_settings (user_id, show_online_presence)
SELECT
  p.id,
  COALESCE(ups.online_visibility, true)
FROM public.profiles p
LEFT JOIN public.user_privacy_settings ups ON ups.user_id = p.id
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. Conversations & Conversation Members
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_type text NOT NULL CHECK (conversation_type IN ('match', 'request')),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id uuid UNIQUE REFERENCES public.matches(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'blocked')),
  last_message_at timestamptz,
  last_message_preview text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON public.conversations;
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_conversations_last_msg
  ON public.conversations (last_message_at DESC NULLS LAST, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_message_id uuid,
  last_read_at timestamptz,
  is_muted boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  CONSTRAINT uq_conversation_members_pair UNIQUE (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conv_members_user_active
  ON public.conversation_members (user_id, is_archived, conversation_id)
  WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------------------
-- 4. Conversation Requests (Direct Messaging Consent Gate)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  initial_message text NOT NULL CHECK (
    char_length(trim(initial_message)) >= 1
    AND char_length(initial_message) <= 1000
  ),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'declined', 'cancelled')
  ),
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CONSTRAINT chk_no_self_conv_request CHECK (sender_id <> receiver_id)
);

-- Prevents duplicate/simultaneous pending requests between the same pair
CREATE UNIQUE INDEX IF NOT EXISTS uq_pending_conv_request_pair
  ON public.conversation_requests (
    LEAST(sender_id, receiver_id),
    GREATEST(sender_id, receiver_id)
  )
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_conv_requests_receiver
  ON public.conversation_requests (receiver_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_conv_requests_sender
  ON public.conversation_requests (sender_id, status, created_at DESC);

-- ---------------------------------------------------------------------------
-- 5. Text-Only Messages, Reactions & Reports (Zero Media / Voice / Binary Columns)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  message_type text NOT NULL DEFAULT 'text' CHECK (
    message_type IN ('text', 'sticker', 'system')
  ),
  content text NOT NULL CHECK (
    char_length(trim(content)) >= 1
    AND char_length(content) <= 4000
  ),
  reply_to_message_id uuid REFERENCES public.messages(id) ON DELETE SET NULL,
  client_nonce text,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_cursor
  ON public.messages (conversation_id, created_at DESC, id DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_messages_client_nonce
  ON public.messages (conversation_id, sender_id, client_nonce)
  WHERE client_nonce IS NOT NULL;

DO $$ BEGIN
  ALTER TABLE public.conversation_members
    ADD CONSTRAINT fk_conv_members_last_read_msg
    FOREIGN KEY (last_read_message_id) REFERENCES public.messages(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction text NOT NULL CHECK (
    char_length(trim(reaction)) >= 1
    AND char_length(reaction) <= 16
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_message_reaction_user UNIQUE (message_id, user_id, reaction)
);

CREATE INDEX IF NOT EXISTS idx_message_reactions_msg
  ON public.message_reactions (message_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason public.report_reason_type NOT NULL,
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  status public.moderation_status_type NOT NULL DEFAULT 'flagged',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_message_report_once UNIQUE (message_id, reporter_id)
);

-- ---------------------------------------------------------------------------
-- 6. Messaging Initialization, Block & Unmatch Integrity Triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_profile_messaging_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_messaging_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_messaging_defaults ON public.profiles;
CREATE TRIGGER trg_profiles_messaging_defaults
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_profile_messaging_defaults();

CREATE OR REPLACE FUNCTION public.handle_user_block_messaging_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Prevent future sends in any shared 1:1 conversation
  UPDATE public.conversations c
  SET status = 'blocked', updated_at = now()
  WHERE c.status <> 'blocked'
    AND EXISTS (
      SELECT 1 FROM public.conversation_members cm1
      WHERE cm1.conversation_id = c.id AND cm1.user_id = NEW.blocker_id
    )
    AND EXISTS (
      SELECT 1 FROM public.conversation_members cm2
      WHERE cm2.conversation_id = c.id AND cm2.user_id = NEW.blocked_id
    );

  -- Decline any pending requests in either direction
  UPDATE public.conversation_requests
  SET status = 'declined', responded_at = now()
  WHERE status = 'pending'
    AND (
      (sender_id = NEW.blocker_id AND receiver_id = NEW.blocked_id)
      OR (sender_id = NEW.blocked_id AND receiver_id = NEW.blocker_id)
    );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_blocks_messaging_cleanup ON public.user_blocks;
CREATE TRIGGER trg_user_blocks_messaging_cleanup
  AFTER INSERT ON public.user_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_block_messaging_cleanup();

CREATE OR REPLACE FUNCTION public.handle_match_unmatched_close_conversation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv_id uuid;
BEGIN
  IF OLD.status = 'active' AND NEW.status = 'unmatched' THEN
    UPDATE public.conversations
    SET status = 'closed', updated_at = now()
    WHERE match_id = NEW.id
      AND status = 'active'
    RETURNING id INTO v_conv_id;

    IF v_conv_id IS NOT NULL THEN
      INSERT INTO public.messages (conversation_id, sender_id, message_type, content)
      VALUES (
        v_conv_id,
        NULL,
        'system',
        'This match connection was closed. Past messages remain read-only for safety.'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_matches_unmatched_close_conv ON public.matches;
CREATE TRIGGER trg_matches_unmatched_close_conv
  AFTER UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_match_unmatched_close_conversation();

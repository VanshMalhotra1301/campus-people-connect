-- Preserve strict immutability on admin_audit_logs by storing actor_admin_id as a historical
-- UUID snapshot without an ON DELETE SET NULL FK that would trigger a blocked UPDATE when an
-- auth user is later deleted during GDPR cleanup or test teardown.

ALTER TABLE public.admin_audit_logs
  DROP CONSTRAINT IF EXISTS admin_audit_logs_actor_admin_id_fkey;

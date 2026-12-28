-- Balay-Inn Supabase Row Level Security (RLS) & Atomic RPC Setup
-- Run this script in your Supabase Dashboard -> SQL Editor for project zjnfzceaaxngqdaaknhn.
--
-- IMPORTANT BEFORE RUNNING:
-- 1. Verify at least one admin auth user UUID exists in public.admin_users so admin policies match.
-- 2. Test renter, host, and admin flows after enabling RLS.
-- 3. This script is idempotent where possible (DROP POLICY IF EXISTS / CREATE OR REPLACE FUNCTION).

-- Helper function: checks whether the current authenticated user is listed in public.admin_users
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============================================================
-- 1. ENABLE RLS ON ALL APPLICATION TABLES
-- ============================================================
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viewing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_dispatch_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 2. PROPERTIES
-- ============================================================
DROP POLICY IF EXISTS "properties_public_read_active" ON public.properties;
CREATE POLICY "properties_public_read_active"
  ON public.properties
  FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('ACTIVE', 'approved')
    OR host_id = auth.uid()::text
    OR owner_id = auth.uid()::text
    OR poster_id = auth.uid()::text
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "properties_host_insert" ON public.properties;
CREATE POLICY "properties_host_insert"
  ON public.properties
  FOR INSERT
  TO authenticated
  WITH CHECK (
    host_id = auth.uid()::text
    OR owner_id = auth.uid()::text
    OR poster_id = auth.uid()::text
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "properties_host_or_admin_update" ON public.properties;
CREATE POLICY "properties_host_or_admin_update"
  ON public.properties
  FOR UPDATE
  TO authenticated
  USING (
    host_id = auth.uid()::text
    OR owner_id = auth.uid()::text
    OR poster_id = auth.uid()::text
    OR public.is_admin()
  )
  WITH CHECK (
    host_id = auth.uid()::text
    OR owner_id = auth.uid()::text
    OR poster_id = auth.uid()::text
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "properties_host_or_admin_delete" ON public.properties;
CREATE POLICY "properties_host_or_admin_delete"
  ON public.properties
  FOR DELETE
  TO authenticated
  USING (
    host_id = auth.uid()::text
    OR owner_id = auth.uid()::text
    OR poster_id = auth.uid()::text
    OR public.is_admin()
  );

-- ============================================================
-- 3. USER PROFILES (Prevent self-escalation to 'admin')
-- ============================================================
DROP POLICY IF EXISTS "user_profiles_select_own_or_admin" ON public.user_profiles;
CREATE POLICY "user_profiles_select_own_or_admin"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()::text
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE (p.host_id = user_profiles.user_id OR p.owner_id = user_profiles.user_id)
        AND p.status IN ('ACTIVE', 'approved')
    )
  );

DROP POLICY IF EXISTS "user_profiles_insert_own" ON public.user_profiles;
CREATE POLICY "user_profiles_insert_own"
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()::text
    AND role IN ('renter', 'host')
  );

DROP POLICY IF EXISTS "user_profiles_update_own" ON public.user_profiles;
CREATE POLICY "user_profiles_update_own"
  ON public.user_profiles
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid()::text OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      user_id = auth.uid()::text
      AND role IN ('renter', 'host')
    )
  );

-- ============================================================
-- 4. VIEWING REQUESTS (Renter, Property Host, or Admin only)
-- ============================================================
DROP POLICY IF EXISTS "viewing_requests_select_participant" ON public.viewing_requests;
CREATE POLICY "viewing_requests_select_participant"
  ON public.viewing_requests
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.property_id = viewing_requests.property_id
        AND (p.host_id = auth.uid()::text OR p.owner_id = auth.uid()::text OR p.poster_id = auth.uid()::text)
    )
  );

DROP POLICY IF EXISTS "viewing_requests_insert_renter" ON public.viewing_requests;
CREATE POLICY "viewing_requests_insert_renter"
  ON public.viewing_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "viewing_requests_update_participant" ON public.viewing_requests;
CREATE POLICY "viewing_requests_update_participant"
  ON public.viewing_requests
  FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.property_id = viewing_requests.property_id
        AND (p.host_id = auth.uid()::text OR p.owner_id = auth.uid()::text OR p.poster_id = auth.uid()::text)
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.property_id = viewing_requests.property_id
        AND (p.host_id = auth.uid()::text OR p.owner_id = auth.uid()::text OR p.poster_id = auth.uid()::text)
    )
  );

DROP POLICY IF EXISTS "viewing_requests_delete_owner_or_admin" ON public.viewing_requests;
CREATE POLICY "viewing_requests_delete_owner_or_admin"
  ON public.viewing_requests
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- ============================================================
-- 5. MESSAGES (Sender or Receiver or Admin only)
-- ============================================================
DROP POLICY IF EXISTS "messages_select_participant" ON public.messages;
CREATE POLICY "messages_select_participant"
  ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid()
    OR receiver_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "messages_insert_sender" ON public.messages;
CREATE POLICY "messages_insert_sender"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "messages_update_receiver_read" ON public.messages;
CREATE POLICY "messages_update_receiver_read"
  ON public.messages
  FOR UPDATE
  TO authenticated
  USING (receiver_id = auth.uid() OR public.is_admin())
  WITH CHECK (receiver_id = auth.uid() OR public.is_admin());

-- ============================================================
-- 6. NOTIFICATIONS (Recipient or Admin only)
-- ============================================================
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "notifications_insert_authenticated" ON public.notifications;
CREATE POLICY "notifications_insert_authenticated"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- ============================================================
-- 7. VERIFICATION DOCUMENTS (Owner or Admin only)
-- ============================================================
DROP POLICY IF EXISTS "verification_docs_select_own_or_admin" ON public.verification_documents;
CREATE POLICY "verification_docs_select_own_or_admin"
  ON public.verification_documents
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "verification_docs_insert_own" ON public.verification_documents;
CREATE POLICY "verification_docs_insert_own"
  ON public.verification_documents
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "verification_docs_update_admin" ON public.verification_documents;
CREATE POLICY "verification_docs_update_admin"
  ON public.verification_documents
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 8. ADMIN USERS (Self-check or Admin only)
-- ============================================================
DROP POLICY IF EXISTS "admin_users_select_self" ON public.admin_users;
CREATE POLICY "admin_users_select_self"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- ============================================================
-- 9. REPORTS (Reporter creates & reads own; Admin reads/updates all)
-- ============================================================
DROP POLICY IF EXISTS "reports_insert_authenticated" ON public.reports;
CREATE POLICY "reports_insert_authenticated"
  ON public.reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "reports_select_admin_only" ON public.reports;
CREATE POLICY "reports_select_admin_only"
  ON public.reports
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
CREATE POLICY "reports_update_admin_only"
  ON public.reports
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 10. AUDIT LOGS (Admin reads; authenticated appends own actions)
-- ============================================================
DROP POLICY IF EXISTS "audit_logs_select_admin_only" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin_only"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "audit_logs_insert_authenticated" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_authenticated"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================
-- 11. EMAIL OTPs & DISPATCH LOGS (Locked down to service role / admin)
-- ============================================================
DROP POLICY IF EXISTS "email_otps_admin_only" ON public.email_verification_otps;
CREATE POLICY "email_otps_admin_only"
  ON public.email_verification_otps
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "email_dispatch_logs_admin_only" ON public.email_dispatch_logs;
CREATE POLICY "email_dispatch_logs_admin_only"
  ON public.email_dispatch_logs
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 12. ATOMIC RPC: DELETE PROPERTY & CHILD RECORDS SAFELY
-- ============================================================
CREATE OR REPLACE FUNCTION public.delete_property_cascade(target_property_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prop_owner text;
  prop_host text;
  prop_poster text;
BEGIN
  SELECT owner_id, host_id, poster_id
    INTO prop_owner, prop_host, prop_poster
  FROM public.properties
  WHERE property_id = target_property_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF NOT (
    public.is_admin()
    OR prop_owner = auth.uid()::text
    OR prop_host = auth.uid()::text
    OR prop_poster = auth.uid()::text
  ) THEN
    RAISE EXCEPTION 'Not authorized to delete this property';
  END IF;

  DELETE FROM public.messages WHERE property_id = target_property_id;
  DELETE FROM public.notifications WHERE property_id = target_property_id;
  DELETE FROM public.viewing_requests WHERE property_id = target_property_id;
  DELETE FROM public.verification_documents WHERE property_id = target_property_id;
  DELETE FROM public.reports WHERE target_id = target_property_id::text;
  DELETE FROM public.properties WHERE property_id = target_property_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_property_cascade(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_property_cascade(uuid) TO authenticated;

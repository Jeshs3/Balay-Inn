-- =========================================================================
-- Balay-Inn: Grant Admin Access to an Existing Supabase Auth Account
-- Run this in your Supabase Dashboard -> SQL Editor (project zjnfzceaaxngqdaaknhn)
--
-- Recommended steps:
-- 1. Create or reuse the administrator account in Supabase Authentication -> Users
--    (use the same email & password you use on the Balay-Inn mobile app).
-- 2. Replace 'YOUR_ADMIN_EMAIL@example.com' below and run this query.
-- 3. No password is stored in this script or in the web app code.
-- =========================================================================

DO $$
DECLARE
  v_admin_email TEXT := 'YOUR_ADMIN_EMAIL@example.com';
  v_user_id     UUID;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(v_admin_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No auth.users account found for email: %. Create it first in Supabase Authentication -> Users.', v_admin_email;
  END IF;

  -- 1. Add user UUID to public.admin_users (used by RLS helper public.is_admin())
  INSERT INTO public.admin_users (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- 2. Ensure public.user_profiles has role = 'admin'
  UPDATE public.user_profiles
  SET
    role = 'admin',
    updated_at = NOW()
  WHERE user_id = v_user_id::text;

  RAISE NOTICE 'Granted Balay-Inn admin access to % (user_id: %)', v_admin_email, v_user_id;
END $$;

-- Verify admin accounts registered in public.admin_users
SELECT au.user_id, up.full_name, up.email, up.role
FROM public.admin_users au
LEFT JOIN public.user_profiles up ON up.user_id = au.user_id::text;

-- =========================================================================
-- Balay-Inn / BH Finder: Manually Create or Update Admin in Supabase
-- Run this script in your Supabase Project -> SQL Editor
-- =========================================================================

-- 1. Enable required extensions for password encryption & UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Define Variables (Configure your desired admin credentials)
DO $$
DECLARE
  v_admin_email    TEXT := 'admin@balayinn.ph';           -- Admin Email
  v_admin_password TEXT := 'SecureAdminPass2026!';         -- Admin Password
  v_admin_name     TEXT := 'City Verification Officer';   -- Administrator Name
  v_admin_phone    TEXT := '+63 32 340 0011';             -- Official Contact Number
  v_user_id        UUID;
  v_encrypted_pw   TEXT;
BEGIN
  -- Generate bcrypt hash (cost factor 10, Supabase standard)
  v_encrypted_pw := crypt(v_admin_password, gen_salt('bf', 10));

  -- Check if user already exists in auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_admin_email;

  IF v_user_id IS NULL THEN
    -- Generate new UUID for the admin user
    v_user_id := uuid_generate_v4();

    -- A. Insert into Supabase Auth table (auth.users)
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      is_super_admin
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_admin_email,
      v_encrypted_pw,
      NOW(),
      NOW(),
      NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', v_admin_name, 'role', 'admin', 'contact_no', v_admin_phone),
      NOW(),
      NOW(),
      '',
      '',
      '',
      '',
      FALSE
    );

    RAISE NOTICE 'Created new Supabase auth user with ID: %', v_user_id;
  ELSE
    -- If user already exists, update password and metadata
    UPDATE auth.users
    SET 
      encrypted_password = v_encrypted_pw,
      email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
      raw_app_meta_data = '{"provider":"email","providers":["email"]}'::jsonb,
      raw_user_meta_data = raw_user_meta_data || jsonb_build_object('name', v_admin_name, 'role', 'admin'),
      updated_at = NOW()
    WHERE id = v_user_id;

    RAISE NOTICE 'Updated existing Supabase auth user with ID: %', v_user_id;
  END IF;

  -- B. Ensure auth.identities record exists (MANDATORY for Supabase password sign-in)
  DELETE FROM auth.identities WHERE user_id = v_user_id AND provider = 'email';

  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    v_user_id::text,
    v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_admin_email),
    'email',
    v_user_id::text,
    NOW(),
    NOW(),
    NOW()
  );

  RAISE NOTICE 'Linked auth.identities for user: %', v_user_id;

  -- C. Upsert into public.users with role = 'admin'
  INSERT INTO public.users (
    id,
    name,
    contact_no,
    email_ad,
    role,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_admin_name,
    v_admin_phone,
    v_admin_email,
    'admin',
    NOW(),
    NOW()
  )
  ON CONFLICT (email_ad) DO UPDATE SET
    role = 'admin',
    name = EXCLUDED.name,
    contact_no = EXCLUDED.contact_no,
    updated_at = NOW();

  -- D. Upsert into public.user_profiles with role = 'admin'
  INSERT INTO public.user_profiles (
    id,
    name,
    email,
    phone,
    is_phone_verified,
    avatar,
    character_id,
    role,
    is_host,
    saved_listing_ids,
    privacy_preferences,
    created_at
  ) VALUES (
    v_user_id::text,
    v_admin_name,
    v_admin_email,
    v_admin_phone,
    TRUE,
    'officer-admin',
    'officer-admin',
    'admin',
    FALSE,
    '[]'::jsonb,
    '{"sharePhoneWithHost": true, "allowLocationTracking": true}'::jsonb,
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    name = EXCLUDED.name,
    email = EXCLUDED.email;

  RAISE NOTICE 'Admin user successfully configured: % with role admin', v_admin_email;
END $$;

-- 3. Verification Query: Confirm the administrator in public.users
SELECT id, name, email_ad, role, contact_no, created_at 
FROM public.users 
WHERE role = 'admin';

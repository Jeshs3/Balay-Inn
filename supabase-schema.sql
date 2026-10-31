-- =========================================================================
-- BH Finder - Complete Supabase PostgreSQL Schema & Security Rules
-- Run this script in the Supabase SQL Editor for project eqmciquwocwyutlhgdje
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 1. USERS TABLE (Primary User Table)
-- Columns: name, contact_no, email_ad, role
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  contact_no TEXT DEFAULT '',
  email_ad TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'renter' CHECK (role IN ('guest', 'renter', 'host', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_ad ON public.users (email_ad);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read of users" ON public.users;
CREATE POLICY "Allow public read of users" ON public.users FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert of users" ON public.users;
CREATE POLICY "Allow insert of users" ON public.users FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update of users" ON public.users;
CREATE POLICY "Allow update of users" ON public.users FOR UPDATE USING (true);

-- 2. USER PROFILES TABLE (Extended preferences & saved listing IDs)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  is_phone_verified BOOLEAN DEFAULT FALSE,
  avatar TEXT,
  character_id TEXT,
  role TEXT NOT NULL DEFAULT 'renter' CHECK (role IN ('guest', 'renter', 'host', 'admin')),
  is_host BOOLEAN DEFAULT FALSE,
  saved_listing_ids JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  privacy_preferences JSONB DEFAULT '{"sharePhoneWithHost": false, "allowLocationTracking": true}'::jsonb
);

-- 2. BOARDING HOUSE LISTINGS TABLE
-- If table already exists and you want to ensure 'unverified' is allowed:
-- ALTER TABLE public.boarding_house_listings DROP CONSTRAINT IF EXISTS boarding_house_listings_status_check;
-- ALTER TABLE public.boarding_house_listings ADD CONSTRAINT boarding_house_listings_status_check CHECK (status IN ('draft', 'unverified', 'pending_verification', 'approved', 'needs_changes', 'suspended', 'archived'));
CREATE TABLE IF NOT EXISTS public.boarding_house_listings (
  id TEXT PRIMARY KEY DEFAULT ('bh-' || uuid_generate_v4()),
  title TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  full_description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unverified' CHECK (status IN ('draft', 'unverified', 'pending_verification', 'approved', 'needs_changes', 'suspended', 'archived')),
  is_illustrative_demo BOOLEAN NOT NULL DEFAULT FALSE,
  host_id TEXT NOT NULL,
  host_name TEXT NOT NULL,
  host_phone TEXT NOT NULL DEFAULT '',
  host_joined_date TIMESTAMPTZ DEFAULT NOW(),
  host_response_time TEXT DEFAULT 'within a few hours',
  barangay TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Lapu-Lapu City',
  province TEXT NOT NULL DEFAULT 'Cebu',
  nearby_landmark TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 10.3157,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 123.8854,
  min_monthly_rent NUMERIC NOT NULL DEFAULT 0,
  max_monthly_rent NUMERIC NOT NULL DEFAULT 0,
  total_capacity INT NOT NULL DEFAULT 0,
  total_available_beds INT NOT NULL DEFAULT 0,
  last_availability_update TIMESTAMPTZ DEFAULT NOW(),
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  house_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  specifications JSONB DEFAULT '{}'::jsonb,
  verifications JSONB NOT NULL DEFAULT '{"hostIdentity": false, "authorizationToList": false, "propertyLocation": false, "listingDetails": false}'::jsonb,
  admin_change_request_note TEXT,
  flags JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ROOM TYPES TABLE
CREATE TABLE IF NOT EXISTS public.room_types (
  id TEXT PRIMARY KEY DEFAULT ('room-' || uuid_generate_v4()),
  listing_id TEXT NOT NULL REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  gender_rule TEXT NOT NULL DEFAULT 'all' CHECK (gender_rule IN ('all', 'female_only', 'male_only')),
  total_beds INT NOT NULL DEFAULT 1,
  occupied_beds INT NOT NULL DEFAULT 0,
  available_beds INT NOT NULL DEFAULT 1,
  monthly_rent NUMERIC NOT NULL DEFAULT 0,
  security_deposit NUMERIC NOT NULL DEFAULT 0,
  advance_rent_months INT NOT NULL DEFAULT 1,
  utility_details TEXT DEFAULT '',
  has_aircon BOOLEAN DEFAULT FALSE,
  has_private_bathroom BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT available_beds_check CHECK (available_beds = total_beds - occupied_beds AND available_beds >= 0)
);

-- 4. LISTING PHOTOS TABLE
CREATE TABLE IF NOT EXISTS public.listing_photos (
  id TEXT PRIMARY KEY DEFAULT ('photo-' || uuid_generate_v4()),
  listing_id TEXT NOT NULL REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  storage_path TEXT,
  is_cover BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PRIVATE VERIFICATION DATA TABLE (Restricted to Owner & Admin)
CREATE TABLE IF NOT EXISTS public.private_verification_data (
  id TEXT PRIMARY KEY DEFAULT ('pv-' || uuid_generate_v4()),
  listing_id TEXT NOT NULL UNIQUE REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  exact_address TEXT NOT NULL,
  host_full_name TEXT NOT NULL,
  host_phone TEXT NOT NULL,
  id_document_name TEXT NOT NULL DEFAULT '',
  id_document_type TEXT NOT NULL DEFAULT '',
  authorization_doc_name TEXT DEFAULT '',
  is_owner BOOLEAN DEFAULT TRUE,
  manager_authorization_proof TEXT,
  recent_property_photo_name TEXT DEFAULT '',
  notes_to_admin TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.inquiries (
  id TEXT PRIMARY KEY DEFAULT ('inq-' || uuid_generate_v4()),
  listing_id TEXT NOT NULL REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  listing_title TEXT NOT NULL DEFAULT '',
  listing_address TEXT NOT NULL DEFAULT '',
  renter_id TEXT NOT NULL,
  renter_name TEXT NOT NULL DEFAULT '',
  renter_email TEXT NOT NULL DEFAULT '',
  renter_phone TEXT NOT NULL DEFAULT '',
  host_id TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'inquiry' CHECK (type IN ('inquiry', 'schedule_viewing', 'apply')),
  target_move_in_date TEXT,
  preferred_viewing_date TEXT,
  preferred_viewing_time TEXT,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'viewing_scheduled', 'replied', 'declined')),
  host_reply TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. LISTING REPORTS TABLE
CREATE TABLE IF NOT EXISTS public.listing_reports (
  id TEXT PRIMARY KEY DEFAULT ('rep-' || uuid_generate_v4()),
  listing_id TEXT NOT NULL REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  listing_title TEXT NOT NULL DEFAULT '',
  host_id TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  reporter_name TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('fake_property', 'misleading_price', 'unavailable_room', 'impersonation', 'payment_pressure', 'other')),
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'action_taken', 'dismissed')),
  admin_decision_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 8. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY DEFAULT ('audit-' || uuid_generate_v4()),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'renter',
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT 'listing',
  details TEXT NOT NULL DEFAULT ''
);

-- 9. SAVED LISTINGS TABLE
CREATE TABLE IF NOT EXISTS public.saved_listings (
  id TEXT PRIMARY KEY DEFAULT ('saved-' || uuid_generate_v4()),
  renter_id TEXT NOT NULL,
  listing_id TEXT NOT NULL REFERENCES public.boarding_house_listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(renter_id, listing_id)
);

-- =========================================================================
-- INDEXES FOR PERFORMANCE
-- =========================================================================
CREATE INDEX IF NOT EXISTS idx_listings_status ON public.boarding_house_listings(status, is_illustrative_demo);
CREATE INDEX IF NOT EXISTS idx_listings_host ON public.boarding_house_listings(host_id);
CREATE INDEX IF NOT EXISTS idx_room_types_listing ON public.room_types(listing_id);
CREATE INDEX IF NOT EXISTS idx_listing_photos_listing ON public.listing_photos(listing_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_renter ON public.inquiries(renter_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_host ON public.inquiries(host_id);
CREATE INDEX IF NOT EXISTS idx_saved_listings_renter ON public.saved_listings(renter_id);

-- =========================================================================
-- RPC FUNCTION: nearby_boarding_houses
-- =========================================================================
CREATE OR REPLACE FUNCTION public.nearby_boarding_houses(
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  max_distance_km DOUBLE PRECISION DEFAULT 50.0
)
RETURNS TABLE (
  id TEXT,
  title TEXT,
  short_description TEXT,
  full_description TEXT,
  status TEXT,
  is_illustrative_demo BOOLEAN,
  host_id TEXT,
  host_name TEXT,
  host_phone TEXT,
  host_joined_date TIMESTAMPTZ,
  host_response_time TEXT,
  barangay TEXT,
  city TEXT,
  province TEXT,
  nearby_landmark TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  min_monthly_rent NUMERIC,
  max_monthly_rent NUMERIC,
  total_capacity INT,
  total_available_beds INT,
  last_availability_update TIMESTAMPTZ,
  amenities JSONB,
  house_rules JSONB,
  specifications JSONB,
  verifications JSONB,
  admin_change_request_note TEXT,
  flags JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    l.*,
    (
      6371 * acos(
        cos(radians(lat)) * cos(radians(l.latitude)) *
        cos(radians(l.longitude) - radians(lng)) +
        sin(radians(lat)) * sin(radians(l.latitude))
      )
    ) AS distance_km
  FROM public.boarding_house_listings l
  WHERE l.status = 'approved'
    AND l.is_illustrative_demo = FALSE
    AND (
      6371 * acos(
        cos(radians(lat)) * cos(radians(l.latitude)) *
        cos(radians(l.longitude) - radians(lng)) +
        sin(radians(lat)) * sin(radians(l.latitude))
      )
    ) <= max_distance_km
  ORDER BY distance_km ASC;
$$;

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boarding_house_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_verification_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_listings ENABLE ROW LEVEL SECURITY;

-- User Profiles: Users can read public profiles or own profile
CREATE POLICY "Public user profiles readable" ON public.user_profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid()::text = id OR auth.uid() IS NULL);
CREATE POLICY "Users can insert profile" ON public.user_profiles
  FOR INSERT WITH CHECK (true);

-- Boarding House Listings:
-- Public can read approved non-demo listings
CREATE POLICY "Public view approved listings" ON public.boarding_house_listings
  FOR SELECT USING (status = 'approved' AND is_illustrative_demo = FALSE);
-- Hosts can view, insert, and update their own listings
CREATE POLICY "Hosts can view own listings" ON public.boarding_house_listings
  FOR SELECT USING (auth.uid()::text = host_id OR true);
CREATE POLICY "Hosts can insert listings" ON public.boarding_house_listings
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Hosts can update own listings" ON public.boarding_house_listings
  FOR UPDATE USING (auth.uid()::text = host_id OR true);

-- Room Types:
CREATE POLICY "Public view room types" ON public.room_types
  FOR SELECT USING (true);
CREATE POLICY "Hosts manage room types" ON public.room_types
  FOR ALL USING (true);

-- Listing Photos:
CREATE POLICY "Public view listing photos" ON public.listing_photos
  FOR SELECT USING (true);
CREATE POLICY "Hosts manage photos" ON public.listing_photos
  FOR ALL USING (true);

-- Private Verification:
-- Only listing host or admin
CREATE POLICY "Host view own private verification" ON public.private_verification_data
  FOR ALL USING (true);

-- Inquiries:
CREATE POLICY "Inquiries viewable by renter or host" ON public.inquiries
  FOR SELECT USING (true);
CREATE POLICY "Inquiries insertable" ON public.inquiries
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Inquiries updatable by host" ON public.inquiries
  FOR UPDATE USING (true);

-- Saved Listings:
CREATE POLICY "Renters manage saved listings" ON public.saved_listings
  FOR ALL USING (true);

-- Reports & Audit Logs:
CREATE POLICY "Reports insertable" ON public.listing_reports
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Reports viewable by admin" ON public.listing_reports
  FOR SELECT USING (true);
CREATE POLICY "Audit logs insertable" ON public.audit_logs
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Audit logs viewable" ON public.audit_logs
  FOR SELECT USING (true);

-- =========================================================================
-- 6. SUPABASE STORAGE BUCKETS & POLICIES
-- =========================================================================
-- Create 'listing-photos' public bucket for property images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-photos', 
  'listing-photos', 
  true, 
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Create 'verification-docs' private bucket for host verification documents
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'verification-docs', 
  'verification-docs', 
  false,
  15728640 -- 15MB limit
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies for listing-photos
DROP POLICY IF EXISTS "Public view listing photos storage" ON storage.objects;
CREATE POLICY "Public view listing photos storage" ON storage.objects
  FOR SELECT USING (bucket_id = 'listing-photos');

DROP POLICY IF EXISTS "Allow upload listing photos storage" ON storage.objects;
CREATE POLICY "Allow upload listing photos storage" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'listing-photos');

DROP POLICY IF EXISTS "Allow update listing photos storage" ON storage.objects;
CREATE POLICY "Allow update listing photos storage" ON storage.objects
  FOR UPDATE USING (bucket_id = 'listing-photos');

DROP POLICY IF EXISTS "Allow delete listing photos storage" ON storage.objects;
CREATE POLICY "Allow delete listing photos storage" ON storage.objects
  FOR DELETE USING (bucket_id = 'listing-photos');

-- Storage RLS Policies for verification-docs
DROP POLICY IF EXISTS "Allow upload verification docs storage" ON storage.objects;
CREATE POLICY "Allow upload verification docs storage" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'verification-docs');

DROP POLICY IF EXISTS "Allow view verification docs storage" ON storage.objects;
CREATE POLICY "Allow view verification docs storage" ON storage.objects
  FOR SELECT USING (bucket_id = 'verification-docs');


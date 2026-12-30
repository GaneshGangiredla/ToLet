-- ============================================================================
-- RENTRADAR DATABASE SCHEMA (SUPABASE POSTGRESQL)
-- Free-tier compatible, RLS-secured, with indexes, triggers, and storage setup
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'seeker' CHECK (role IN ('seeker', 'owner', 'admin')),
  city TEXT DEFAULT '',
  avatar_url TEXT,
  is_verified_owner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);

-- ============================================================================
-- 2. PROPERTIES (Owner-listed & Promoted Verified Listings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN (
      'Single Room', '1 BHK', '2 BHK', '3 BHK', '4 BHK',
      'Independent House', 'Apartment', 'PG', 'Hostel',
      'Shared Room', 'Commercial Property'
    )
  ),
  property_type TEXT NOT NULL DEFAULT 'Residential',
  monthly_rent INTEGER NOT NULL CHECK (monthly_rent >= 0),
  security_deposit INTEGER NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  maintenance_charges INTEGER NOT NULL DEFAULT 0 CHECK (maintenance_charges >= 0),
  available_from DATE,
  preferred_tenant TEXT DEFAULT 'Any' CHECK (
    preferred_tenant IN ('Any', 'Family', 'Bachelors', 'Students', 'Working Professionals', 'Girls Only', 'Boys Only')
  ),
  bedrooms INTEGER NOT NULL DEFAULT 1 CHECK (bedrooms >= 0),
  bathrooms INTEGER NOT NULL DEFAULT 1 CHECK (bathrooms >= 0),
  furnishing_status TEXT NOT NULL DEFAULT 'Unfurnished' CHECK (
    furnishing_status IN ('Unfurnished', 'Semi-Furnished', 'Fully Furnished')
  ),
  floor_number INTEGER DEFAULT 0,
  total_floors INTEGER DEFAULT 1,
  facilities JSONB NOT NULL DEFAULT '{
    "water": true,
    "electricity": true,
    "parking": false,
    "wifi": false,
    "kitchen": false,
    "balcony": false,
    "lift": false,
    "security": false,
    "washing_machine": false
  }'::jsonb,
  state TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT '',
  complete_address TEXT NOT NULL DEFAULT '',
  pin_code TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  owner_name TEXT NOT NULL DEFAULT '',
  mobile_number TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT DEFAULT '',
  preferred_contact_method TEXT DEFAULT 'Call & WhatsApp' CHECK (
    preferred_contact_method IN ('Call & WhatsApp', 'Call Only', 'WhatsApp Only', 'In-App Enquiry')
  ),
  status TEXT NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'rented', 'pending', 'expired', 'removed')
  ),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  views_count INTEGER NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL DEFAULT 'owner' CHECK (source_type IN ('owner', 'community_promoted')),
  community_upload_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_properties_owner ON public.properties(owner_id);
CREATE INDEX IF NOT EXISTS idx_properties_status ON public.properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_city_area ON public.properties(city, area);
CREATE INDEX IF NOT EXISTS idx_properties_pin ON public.properties(pin_code);
CREATE INDEX IF NOT EXISTS idx_properties_rent ON public.properties(monthly_rent);
CREATE INDEX IF NOT EXISTS idx_properties_category ON public.properties(category);
CREATE INDEX IF NOT EXISTS idx_properties_coords ON public.properties(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_properties_mobile ON public.properties(mobile_number);

-- ============================================================================
-- 3. PROPERTY IMAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_property_images_prop ON public.property_images(property_id);

-- ============================================================================
-- 4. COMMUNITY UPLOADS (Smart TO-LET Board Capture)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.community_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contributor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  storage_path TEXT,
  extracted_text TEXT DEFAULT '',
  detected_phone TEXT DEFAULT '',
  detected_rent INTEGER,
  detected_bhk TEXT DEFAULT '',
  detected_property_type TEXT DEFAULT 'Room / Flat',
  detected_availability TEXT DEFAULT '',
  contact_name TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  approximate_address TEXT NOT NULL DEFAULT '',
  city TEXT DEFAULT '',
  area TEXT DEFAULT '',
  pin_code TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'PENDING VERIFICATION' CHECK (
    verification_status IN ('PENDING VERIFICATION', 'APPROVED', 'REJECTED', 'CLAIMED')
  ),
  claimed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  promoted_property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  reviewer_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_status ON public.community_uploads(verification_status);
CREATE INDEX IF NOT EXISTS idx_community_contributor ON public.community_uploads(contributor_id);
CREATE INDEX IF NOT EXISTS idx_community_coords ON public.community_uploads(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_community_phone ON public.community_uploads(detected_phone);

-- ============================================================================
-- 5. FAVOURITES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

CREATE INDEX IF NOT EXISTS idx_favourites_user ON public.favourites(user_id);

-- ============================================================================
-- 6. ENQUIRIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  seeker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seeker_name TEXT NOT NULL,
  seeker_phone TEXT NOT NULL,
  seeker_email TEXT DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_seeker ON public.enquiries(seeker_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_owner ON public.enquiries(owner_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_property ON public.enquiries(property_id);

-- ============================================================================
-- 7. REPORTS (Suspicious / Fraudulent / Expired Listings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
  community_upload_id UUID REFERENCES public.community_uploads(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);

-- ============================================================================
-- 8. PROPERTY VERIFICATIONS (Owner Claims & Admin Verification Log)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.property_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
  community_upload_id UUID REFERENCES public.community_uploads(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verification_type TEXT NOT NULL DEFAULT 'owner_claim' CHECK (
    verification_type IN ('owner_claim', 'admin_review', 'document_check')
  ),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================================

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_properties ON public.properties;
CREATE TRIGGER set_updated_at_properties BEFORE UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_community ON public.community_uploads;
CREATE TRIGGER set_updated_at_community BEFORE UPDATE ON public.community_uploads
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_enquiries ON public.enquiries;
CREATE TRIGGER set_updated_at_enquiries BEFORE UPDATE ON public.enquiries
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_reports ON public.reports;
CREATE TRIGGER set_updated_at_reports BEFORE UPDATE ON public.reports
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_verifications ON public.property_verifications;
CREATE TRIGGER set_updated_at_verifications BEFORE UPDATE ON public.property_verifications
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' IN ('seeker', 'owner') THEN NEW.raw_user_meta_data->>'role'
      ELSE 'seeker'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Admin helper (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Safe view counter RPC
CREATE OR REPLACE FUNCTION public.increment_property_views(prop_id UUID)
RETURNS VOID AS $$
  UPDATE public.properties
  SET views_count = views_count + 1
  WHERE id = prop_id AND status = 'available';
$$ LANGUAGE sql SECURITY DEFINER;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_verifications ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Users can view own profile or public owner names"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
    OR public.is_admin()
  );

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- PROPERTIES POLICIES
CREATE POLICY "Public can view available or rented listings"
  ON public.properties FOR SELECT
  USING (
    status IN ('available', 'rented')
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Authenticated owners can insert properties"
  ON public.properties FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update own properties or admin"
  ON public.properties FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "Owners can delete own properties or admin"
  ON public.properties FOR DELETE
  USING (auth.uid() = owner_id OR public.is_admin());

-- PROPERTY IMAGES POLICIES
CREATE POLICY "Public can view images of visible properties"
  ON public.property_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id
        AND (p.status IN ('available', 'rented') OR p.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Property owners can manage their property images"
  ON public.property_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND (p.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- COMMUNITY UPLOADS POLICIES
-- Public can ONLY see APPROVED community discoveries. Contributors see their own. Admins see all.
CREATE POLICY "View approved community uploads or own or admin"
  ON public.community_uploads FOR SELECT
  USING (
    verification_status = 'APPROVED'
    OR contributor_id = auth.uid()
    OR claimed_by = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Authenticated users can submit TO-LET boards"
  ON public.community_uploads FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND (contributor_id IS NULL OR contributor_id = auth.uid()));

CREATE POLICY "Contributors can update own pending uploads or admin"
  ON public.community_uploads FOR UPDATE
  USING (
    (contributor_id = auth.uid() AND verification_status = 'PENDING VERIFICATION')
    OR public.is_admin()
  );

CREATE POLICY "Contributors can delete own pending uploads or admin"
  ON public.community_uploads FOR DELETE
  USING (
    (contributor_id = auth.uid() AND verification_status = 'PENDING VERIFICATION')
    OR public.is_admin()
  );

-- Safe public view for approved community discoveries (never exposes unverified phone numbers)
CREATE OR REPLACE VIEW public.public_community_discoveries AS
SELECT
  id,
  image_url,
  detected_rent,
  detected_bhk,
  detected_property_type,
  detected_availability,
  latitude,
  longitude,
  approximate_address,
  city,
  area,
  pin_code,
  verification_status,
  promoted_property_id,
  created_at
FROM public.community_uploads
WHERE verification_status = 'APPROVED';

-- FAVOURITES POLICIES
CREATE POLICY "Users manage own favourites"
  ON public.favourites FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ENQUIRIES POLICIES
CREATE POLICY "Seekers and owners can view their enquiries"
  ON public.enquiries FOR SELECT
  USING (auth.uid() = seeker_id OR auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "Authenticated users can send enquiries"
  ON public.enquiries FOR INSERT
  WITH CHECK (auth.uid() = seeker_id);

CREATE POLICY "Owners can update enquiry status"
  ON public.enquiries FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_admin());

-- REPORTS POLICIES
CREATE POLICY "Authenticated users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users see own reports, admins see all"
  ON public.reports FOR SELECT
  USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can update reports"
  ON public.reports FOR UPDATE
  USING (public.is_admin());

-- PROPERTY VERIFICATIONS POLICIES
CREATE POLICY "Users see own verification requests, admins see all"
  ON public.property_verifications FOR SELECT
  USING (requested_by = auth.uid() OR public.is_admin());

CREATE POLICY "Authenticated users can request owner claim/verification"
  ON public.property_verifications FOR INSERT
  WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Admins can update verifications"
  ON public.property_verifications FOR UPDATE
  USING (public.is_admin());

-- ============================================================================
-- STORAGE BUCKET & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'property-media',
  'property-media',
  true,
  5242880, -- 5 MB limit per file (free-tier friendly)
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for property-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'property-media');

CREATE POLICY "Authenticated users can upload to property-media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'property-media'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can delete own uploaded files in property-media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'property-media'
    AND auth.uid() = owner
  );

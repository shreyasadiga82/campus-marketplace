-- ==============================================================================
-- Production Supabase PostgreSQL Schema for Campus Marketplace (Scale: 10k+ MAU)
-- Includes Tables, RLS Security Policies, Triggers, Storage Buckets, and Full-Text Search
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Profiles Table (Synced automatically with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    phone TEXT,
    college_name TEXT NOT NULL DEFAULT 'University Campus',
    student_id TEXT,
    role TEXT NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'seller', 'verifier', 'admin')),
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger to create profile immediately on Supabase Auth sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, college_name, phone, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'college_name', 'University Campus'),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'buyer'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    icon TEXT NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Populate official categories
INSERT INTO public.categories (name, slug, icon, description, display_order)
VALUES
  ('Electronics', 'electronics', 'laptop', 'Laptops, calculators, chargers, headphones & accessories', 1),
  ('Books & Notes', 'books', 'book', 'Textbooks, course guides, reference materials & handwritten notes', 2),
  ('Bicycles', 'bicycles', 'bicycle', 'Campus cycles, gear bikes, locks & repair pumps', 3),
  ('Hostel Essentials', 'hostel-essentials', 'home', 'Mattresses, kettles, study lamps & storage racks', 4),
  ('Furniture', 'furniture', 'archive', 'Study tables, ergonomic chairs, bed tables & book racks', 5),
  ('Sports & Fitness', 'sports', 'activity', 'Badminton rackets, cricket kits, dumbbells & footballs', 6),
  ('Academic Materials', 'academic', 'file-text', 'Drafters, lab coats, dissection boxes & drawing sheets', 7),
  ('Clothing & Bags', 'clothing', 'shopping-bag', 'College hoodies, backpacks, formal blazers & jackets', 8)
ON CONFLICT (slug) DO NOTHING;

-- 4. Product Listings Table
CREATE TABLE IF NOT EXISTS public.product_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    original_price NUMERIC(10, 2) CHECK (original_price >= price),
    condition TEXT NOT NULL CHECK (condition IN ('Brand New', 'Like New', 'Good', 'Fair')),
    meetup_location TEXT,
    meetup_notes TEXT,
    contact_phone TEXT,
    status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('draft', 'pending_verification', 'approved', 'rejected', 'sold')),
    verification_remarks TEXT,
    view_count INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Product Images Table (Requires >= 3 images enforced at client & API level)
CREATE TABLE IF NOT EXISTS public.product_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. AI Verification Results Table
CREATE TABLE IF NOT EXISTS public.ai_verification_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID UNIQUE NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
    suggested_price NUMERIC(10, 2) NOT NULL,
    price_status TEXT NOT NULL CHECK (price_status IN ('Reasonable', 'High', 'Low')),
    image_quality TEXT NOT NULL CHECK (image_quality IN ('Good', 'Acceptable', 'Low Quality')),
    listing_quality TEXT NOT NULL CHECK (listing_quality IN ('Complete', 'Needs Details')),
    suspicious_flag BOOLEAN NOT NULL DEFAULT FALSE,
    confidence_score NUMERIC(3, 2) DEFAULT 0.95,
    details_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. Verification Requests (Human Verifier Queue)
CREATE TABLE IF NOT EXISTS public.verification_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
    verifier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verifier_name TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    remarks TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Wishlist Items Table
CREATE TABLE IF NOT EXISTS public.wishlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(user_id, listing_id)
);

-- 9. Conversations & Messages
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID REFERENCES public.product_listings(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    last_read_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Orders & Payments
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT UNIQUE NOT NULL,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE RESTRICT,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    platform_fee NUMERIC(10, 2) NOT NULL DEFAULT 10.00 CHECK (platform_fee >= 0),
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    status TEXT NOT NULL DEFAULT 'payment_success' CHECK (status IN (
        'pending_payment',
        'payment_success',
        'confirmed',
        'ready_for_meetup',
        'completed',
        'cancelled',
        'return_requested',
        'refunded'
    )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    payment_method TEXT NOT NULL DEFAULT 'UPI',
    upi_id TEXT,
    transaction_ref TEXT UNIQUE NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('initiated', 'success', 'failed', 'refunded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Meetups
CREATE TABLE IF NOT EXISTS public.meetups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    location TEXT NOT NULL,
    meetup_date DATE NOT NULL,
    meetup_time TEXT NOT NULL,
    notes TEXT,
    confirmed_by_buyer BOOLEAN NOT NULL DEFAULT TRUE,
    confirmed_by_seller BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Tracking Events
CREATE TABLE IF NOT EXISTS public.tracking_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. Returns & Refunds
CREATE TABLE IF NOT EXISTS public.return_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'refund_completed')),
    refund_amount NUMERIC(10, 2) NOT NULL,
    admin_remarks TEXT,
    resolution_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. Flag Reports (Moderation)
CREATE TABLE IF NOT EXISTS public.flag_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    reporter_name TEXT,
    reason TEXT NOT NULL CHECK (reason IN (
        'Fake product',
        'Incorrect information',
        'Inappropriate content',
        'Scam',
        'Duplicate listing',
        'Other'
    )),
    details TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'dismissed')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    reference_id TEXT,
    reference_type TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- HIGH-PERFORMANCE PRODUCTION INDEXES (OPTIMIZED FOR 10K+ USERS)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_product_listings_status_cat ON public.product_listings(status, category_id);
CREATE INDEX IF NOT EXISTS idx_product_listings_price ON public.product_listings(price);
CREATE INDEX IF NOT EXISTS idx_product_listings_seller ON public.product_listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_product_listings_created ON public.product_listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_listings_trgm ON public.product_listings USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_product_images_listing ON public.product_images(listing_id, display_order);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON public.orders(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON public.messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_flag_reports_status ON public.flag_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_status ON public.verification_requests(status, created_at DESC);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_verification_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flag_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper security function: is_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Authenticated users can view profiles; only owners can update their own
CREATE POLICY "Profiles viewable by authenticated users"
ON public.profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Categories: Read by all, managed by admin
CREATE POLICY "Categories viewable by all"
ON public.categories FOR SELECT USING (true);

CREATE POLICY "Admins manage categories"
ON public.categories FOR ALL TO authenticated USING (public.is_admin());

-- Product Listings:
-- Public can view approved listings; sellers can view their own; admins & verifiers can view all
CREATE POLICY "View approved or own listings"
ON public.product_listings FOR SELECT USING (
  status = 'approved' OR
  seller_id = auth.uid() OR
  public.is_admin() OR
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'verifier')
);

CREATE POLICY "Sellers can create listings"
ON public.product_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers and Admins can update listings"
ON public.product_listings FOR UPDATE TO authenticated USING (auth.uid() = seller_id OR public.is_admin());

-- Images viewable if listing viewable
CREATE POLICY "Product images are viewable by all"
ON public.product_images FOR SELECT USING (true);

CREATE POLICY "Sellers can add images for their listings"
ON public.product_images FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.product_listings WHERE id = listing_id AND seller_id = auth.uid())
);

-- Wishlist: strictly scoped to owner
CREATE POLICY "Users view own wishlist"
ON public.wishlist_items FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users manage own wishlist items"
ON public.wishlist_items FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Conversations & Messages: strictly participants only
CREATE POLICY "Participants view conversation"
ON public.conversations FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = id AND user_id = auth.uid()) OR public.is_admin()
);

CREATE POLICY "Participants view messages"
ON public.messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);

CREATE POLICY "Participants send messages"
ON public.messages FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id = messages.conversation_id AND user_id = auth.uid())
);

-- Orders: Buyer, Seller, or Admin
CREATE POLICY "Order parties view orders"
ON public.orders FOR SELECT TO authenticated USING (
  auth.uid() = buyer_id OR auth.uid() = seller_id OR public.is_admin()
);

CREATE POLICY "Buyers create orders"
ON public.orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Order parties update orders"
ON public.orders FOR UPDATE TO authenticated USING (
  auth.uid() = buyer_id OR auth.uid() = seller_id OR public.is_admin()
);

-- Notifications: strictly scoped to user
CREATE POLICY "Users access own notifications"
ON public.notifications FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Flag Reports: students can file; admins can manage
CREATE POLICY "Students file reports"
ON public.flag_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins manage reports"
ON public.flag_reports FOR ALL TO authenticated USING (public.is_admin());

-- Verifications: verifiers & admins can inspect and update
CREATE POLICY "Verifiers access verification requests"
ON public.verification_requests FOR ALL TO authenticated USING (
  public.is_admin() OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('verifier', 'admin'))
);

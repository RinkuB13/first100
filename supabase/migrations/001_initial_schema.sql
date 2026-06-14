-- ─────────────────────────────────────────────────────────────────────────────
-- FIRST100 — Initial Schema
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable UUID extension (already enabled in Supabase by default)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── ENUMS ────────────────────────────────────────────────────────────────────

CREATE TYPE user_role   AS ENUM ('founder', 'explorer');
CREATE TYPE swipe_action AS ENUM ('left', 'right', 'up', 'down');

-- ─── USERS ────────────────────────────────────────────────────────────────────
-- Extends Supabase auth.users with app-specific fields.

CREATE TABLE public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL UNIQUE,
  role        user_role NOT NULL DEFAULT 'explorer',
  name        TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.users IS 'App user profiles — extends Supabase auth.users';

-- ─── PRODUCTS ─────────────────────────────────────────────────────────────────

CREATE TABLE public.products (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  tagline     TEXT NOT NULL,
  image_url   TEXT NOT NULL,
  website_url TEXT NOT NULL,
  founder_id  UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT products_name_length     CHECK (char_length(name) BETWEEN 2 AND 60),
  CONSTRAINT products_tagline_length  CHECK (char_length(tagline) BETWEEN 10 AND 120)
);

COMMENT ON TABLE public.products IS 'Products submitted by founders';

CREATE INDEX idx_products_founder_id ON public.products(founder_id);
CREATE INDEX idx_products_created_at ON public.products(created_at DESC);

-- ─── SWIPES ───────────────────────────────────────────────────────────────────

CREATE TABLE public.swipes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  action      swipe_action NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- A user can only swipe a product once
  CONSTRAINT swipes_unique_user_product UNIQUE (user_id, product_id)
);

COMMENT ON TABLE public.swipes IS 'User swipe actions on products';

CREATE INDEX idx_swipes_product_id  ON public.swipes(product_id);
CREATE INDEX idx_swipes_user_id     ON public.swipes(user_id);
CREATE INDEX idx_swipes_action      ON public.swipes(action);

-- ─── WAITLIST JOINS ───────────────────────────────────────────────────────────

CREATE TABLE public.waitlist_joins (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- A user can only join a waitlist once per product
  CONSTRAINT waitlist_unique_user_product UNIQUE (user_id, product_id)
);

COMMENT ON TABLE public.waitlist_joins IS 'Users who joined a product waitlist (swipe up)';

CREATE INDEX idx_waitlist_product_id ON public.waitlist_joins(product_id);
CREATE INDEX idx_waitlist_user_id    ON public.waitlist_joins(user_id);

-- ─── PRODUCT IMPRESSIONS ──────────────────────────────────────────────────────
-- Lightweight counter: incremented when a product card is shown in the feed.

CREATE TABLE public.impressions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT impressions_unique_user_product UNIQUE (user_id, product_id)
);

COMMENT ON TABLE public.impressions IS 'Recorded when a product card is shown to a user';

CREATE INDEX idx_impressions_product_id ON public.impressions(product_id);

-- ─── PRODUCT METRICS VIEW ────────────────────────────────────────────────────
-- Denormalised view used by the founder dashboard and feed ranking.
-- score = (waitlist * 5) + (clicks * 3) + (right_swipes * 1) - (left_swipes * 1)

CREATE OR REPLACE VIEW public.product_metrics AS
SELECT
  p.id                                                        AS product_id,
  p.name,
  p.founder_id,

  COUNT(DISTINCT i.id)                                        AS impressions,

  COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'right')     AS right_swipes,
  COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'left')      AS left_swipes,
  COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'down')      AS click_count,
  COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'up')        AS waitlist_swipes,

  COUNT(DISTINCT w.id)                                        AS waitlist_count,

  (
    COUNT(DISTINCT w.id)                                         * 5 +
    COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'down')        * 3 +
    COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'right')       * 1 -
    COUNT(DISTINCT s.id) FILTER (WHERE s.action = 'left')        * 1
  )                                                           AS score

FROM public.products p
LEFT JOIN public.impressions   i ON i.product_id = p.id
LEFT JOIN public.swipes        s ON s.product_id = p.id
LEFT JOIN public.waitlist_joins w ON w.product_id = p.id
GROUP BY p.id, p.name, p.founder_id;

COMMENT ON VIEW public.product_metrics IS
  'Aggregated metrics + score per product. Used by dashboard and feed ranking.';

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────

ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_joins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impressions    ENABLE ROW LEVEL SECURITY;

-- users: read own row, update own row
CREATE POLICY "users_select_own"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "users_update_own"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- products: anyone authenticated can read; only founder can insert/update/delete
CREATE POLICY "products_select_authenticated"
  ON public.products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "products_insert_founder"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = founder_id);

CREATE POLICY "products_update_own"
  ON public.products FOR UPDATE
  TO authenticated
  USING (auth.uid() = founder_id);

CREATE POLICY "products_delete_own"
  ON public.products FOR DELETE
  TO authenticated
  USING (auth.uid() = founder_id);

-- swipes: authenticated users can insert/read own swipes
CREATE POLICY "swipes_insert_own"
  ON public.swipes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "swipes_select_own"
  ON public.swipes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- waitlist_joins: authenticated users insert/read own joins
CREATE POLICY "waitlist_insert_own"
  ON public.waitlist_joins FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "waitlist_select_own"
  ON public.waitlist_joins FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- impressions: authenticated users insert/read own impressions
CREATE POLICY "impressions_insert_own"
  ON public.impressions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "impressions_select_own"
  ON public.impressions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ─── AUTO-CREATE USER PROFILE ON SIGNUP ──────────────────────────────────────
-- Trigger: when a new auth.users row is created, insert into public.users

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role, name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    'explorer',                                    -- default role
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

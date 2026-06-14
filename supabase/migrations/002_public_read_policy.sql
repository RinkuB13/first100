-- ─────────────────────────────────────────────────────────────────────────────
-- FIRST100 — Phase 5: Public read access for discovery feed
--
-- The feed must be browsable without an account (explorers can swipe
-- anonymously; writes still require auth).  Add anon SELECT policies
-- on products and impressions so the product_metrics view is also
-- readable by the anon role.
-- ─────────────────────────────────────────────────────────────────────────────

-- Allow anonymous users to read products (public product catalog)
CREATE POLICY "products_select_anon"
  ON public.products FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to read the impressions table
-- (needed so product_metrics view resolves for anon role)
CREATE POLICY "impressions_select_anon"
  ON public.impressions FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to read swipes (aggregate counts in metrics view)
CREATE POLICY "swipes_select_anon"
  ON public.swipes FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to read waitlist_joins (aggregate counts in metrics view)
CREATE POLICY "waitlist_select_anon"
  ON public.waitlist_joins FOR SELECT
  TO anon
  USING (true);

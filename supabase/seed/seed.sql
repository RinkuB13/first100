-- ─────────────────────────────────────────────────────────────────────────────
-- FIRST100 — Seed Data (development only)
-- Run AFTER 001_initial_schema.sql
-- Manually insert a test founder and 3 products for UI development.
-- ─────────────────────────────────────────────────────────────────────────────

-- NOTE: Replace 'your-test-user-uuid' with a real user ID from auth.users
--       after signing in with Google once in development.

-- Example seed products (adjust founder_id after first login):
/*
INSERT INTO public.products (name, tagline, image_url, website_url, founder_id)
VALUES
  (
    'SnapNote',
    'Capture ideas instantly — no login, no friction.',
    'https://images.unsplash.com/photo-1517842645767-c639042777db?w=800',
    'https://snapnote.app',
    'your-test-user-uuid'
  ),
  (
    'DailyFlow',
    'The habit tracker that gets out of your way.',
    'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800',
    'https://dailyflow.app',
    'your-test-user-uuid'
  ),
  (
    'PitchDeck AI',
    'Turn your idea into a compelling investor deck in 5 minutes.',
    'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800',
    'https://pitchdeck.ai',
    'your-test-user-uuid'
  );
*/

-- After inserting, verify with:
-- SELECT * FROM public.product_metrics;

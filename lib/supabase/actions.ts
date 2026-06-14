/**
 * lib/supabase/actions.ts
 *
 * All Phase 5 database operations.
 * Server-side only — import in Route Handlers and Server Components.
 *
 * Every function returns a typed result and never throws.
 */

import { createClient } from "./server";
import type { Product, ProductMetrics, SwipeAction } from "@/types/index";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DbResult<T> {
  data: T | null;
  error: string | null;
}

// Row shape returned by the product_metrics view joined with products
interface FeedRow {
  product_id: string;
  name: string;
  founder_id: string;
  impressions: number;
  right_swipes: number;
  left_swipes: number;
  click_count: number;
  waitlist_count: number;
  score: number;
  // from products join
  tagline: string;
  image_url: string;
  website_url: string;
  created_at: string;
}

// ─── Feed ─────────────────────────────────────────────────────────────────────

/**
 * Returns all products ordered by ranking score DESC.
 * Excludes products the current user has already swiped (if userId provided).
 */
export async function getFeedProducts(userId?: string): Promise<DbResult<Product[]>> {
  try {
    const supabase = createClient();

    // Join product_metrics (for score + counts) with products (for content fields)
    let query = supabase
      .from("product_metrics")
      .select(`
        product_id,
        name,
        founder_id,
        impressions,
        right_swipes,
        left_swipes,
        click_count,
        waitlist_count,
        score,
        products!inner (
          tagline,
          image_url,
          website_url,
          created_at
        )
      `)
      .order("score", { ascending: false });

    // Exclude already-swiped products for authenticated users
    if (userId) {
      const { data: swiped } = await supabase
        .from("swipes")
        .select("product_id")
        .eq("user_id", userId);

      const swipedIds = swiped?.map((s) => s.product_id) ?? [];
      if (swipedIds.length > 0) {
        query = query.not("product_id", "in", `(${swipedIds.join(",")})`);
      }
    }

    const { data, error } = await query;

    if (error) {
      console.error("[actions/getFeedProducts]", error.message);
      return { data: null, error: error.message };
    }

    const products: Product[] = (data ?? []).map((row) => {
      // Supabase returns joined table as nested object
      const p = (row as unknown as { products: { tagline: string; image_url: string; website_url: string; created_at: string } }).products;
      return {
        id:               row.product_id,
        name:             row.name,
        tagline:          p.tagline,
        image_url:        p.image_url,
        website_url:      p.website_url,
        founder_id:       row.founder_id,
        created_at:       p.created_at,
        score:            Number(row.score),
        right_swipes:     Number(row.right_swipes),
        left_swipes:      Number(row.left_swipes),
        waitlist_count:   Number(row.waitlist_count),
        click_count:      Number(row.click_count),
        impression_count: Number(row.impressions),
      };
    });

    return { data: products, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[actions/getFeedProducts] Unexpected:", msg);
    return { data: null, error: msg };
  }
}

// ─── Swipe ────────────────────────────────────────────────────────────────────

/**
 * Records a swipe action.
 * - For 'up': also inserts into waitlist_joins.
 * - Duplicate swipes on the same product are silently ignored (upsert).
 */
export async function recordSwipe(
  userId: string,
  productId: string,
  action: SwipeAction,
): Promise<DbResult<{ id: string }>> {
  try {
    const supabase = createClient();

    // Upsert — if the user already swiped this product, update action
    const { data, error } = await supabase
      .from("swipes")
      .upsert(
        { user_id: userId, product_id: productId, action },
        { onConflict: "user_id,product_id", ignoreDuplicates: false },
      )
      .select("id")
      .single();

    if (error) {
      console.error("[actions/recordSwipe]", error.message);
      return { data: null, error: error.message };
    }

    console.log(`[actions/recordSwipe] ${action} on ${productId} by ${userId}`);

    // For UP swipes, also join waitlist
    if (action === "up") {
      await recordWaitlist(userId, productId);
    }

    return { data: { id: data.id }, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[actions/recordSwipe] Unexpected:", msg);
    return { data: null, error: msg };
  }
}

// ─── Waitlist ─────────────────────────────────────────────────────────────────

export async function recordWaitlist(
  userId: string,
  productId: string,
): Promise<DbResult<{ id: string }>> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("waitlist_joins")
      .upsert(
        { user_id: userId, product_id: productId },
        { onConflict: "user_id,product_id", ignoreDuplicates: true },
      )
      .select("id")
      .single();

    if (error && error.code !== "23505") {
      // 23505 = unique_violation (already joined) — not an error
      console.error("[actions/recordWaitlist]", error.message);
      return { data: null, error: error.message };
    }

    console.log(`[actions/recordWaitlist] ${userId} joined waitlist for ${productId}`);
    return { data: data ? { id: data.id } : { id: "" }, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[actions/recordWaitlist] Unexpected:", msg);
    return { data: null, error: msg };
  }
}

// ─── Impression ───────────────────────────────────────────────────────────────

/**
 * Records a product impression (card shown in feed).
 * Silently ignores duplicates — one impression per user per product.
 */
export async function recordImpression(
  userId: string,
  productId: string,
): Promise<DbResult<null>> {
  try {
    const supabase = createClient();

    const { error } = await supabase
      .from("impressions")
      .upsert(
        { user_id: userId, product_id: productId },
        { onConflict: "user_id,product_id", ignoreDuplicates: true },
      );

    if (error && error.code !== "23505") {
      console.error("[actions/recordImpression]", error.message);
      return { data: null, error: error.message };
    }

    return { data: null, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[actions/recordImpression] Unexpected:", msg);
    return { data: null, error: msg };
  }
}

// ─── Founder dashboard ────────────────────────────────────────────────────────

/**
 * Returns all products submitted by a founder, with full metrics.
 */
export async function getFounderProducts(
  founderId: string,
): Promise<DbResult<(Product & ProductMetrics)[]>> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("product_metrics")
      .select(`
        product_id,
        name,
        founder_id,
        impressions,
        right_swipes,
        left_swipes,
        click_count,
        waitlist_count,
        score,
        products!inner (
          tagline,
          image_url,
          website_url,
          created_at
        )
      `)
      .eq("founder_id", founderId)
      .order("score", { ascending: false });

    if (error) {
      console.error("[actions/getFounderProducts]", error.message);
      return { data: null, error: error.message };
    }

    const products = (data ?? []).map((row) => {
      const p = (row as unknown as { products: { tagline: string; image_url: string; website_url: string; created_at: string } }).products;
      return {
        // Product fields
        id:               row.product_id,
        name:             row.name,
        tagline:          p.tagline,
        image_url:        p.image_url,
        website_url:      p.website_url,
        founder_id:       row.founder_id,
        created_at:       p.created_at,
        // Metrics fields
        product_id:       row.product_id,
        impressions:      Number(row.impressions),
        right_swipes:     Number(row.right_swipes),
        left_swipes:      Number(row.left_swipes),
        click_count:      Number(row.click_count),
        waitlist_count:   Number(row.waitlist_count),
        score:            Number(row.score),
        impression_count: Number(row.impressions),
      };
    });

    return { data: products, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[actions/getFounderProducts] Unexpected:", msg);
    return { data: null, error: msg };
  }
}

import type { ProductMetrics } from "@/types";

/**
 * Ranking score formula:
 *   score = (waitlist_count * 5) + (click_count * 3) + (right_swipes * 1) - (left_swipes * 1)
 *
 * This mirrors the SQL view `product_metrics.score`.
 * Used for client-side sorting when the view isn't available.
 */
export function computeScore(m: Pick<ProductMetrics, "waitlist_count" | "click_count" | "right_swipes" | "left_swipes">): number {
  return (
    m.waitlist_count * 5 +
    m.click_count    * 3 +
    m.right_swipes   * 1 -
    m.left_swipes    * 1
  );
}

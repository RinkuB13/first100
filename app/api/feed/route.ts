/**
 * app/api/feed/route.ts
 *
 * GET /api/feed
 *
 * Returns products ranked by score DESC.
 * Excludes products already swiped by the authenticated user (if logged in).
 * Anonymous users get the full ranked list.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getFeedProducts } from "@/lib/supabase/actions";
import type { ApiResponse } from "@/types/index";
import type { Product } from "@/types/index";

export async function GET(): Promise<NextResponse<ApiResponse<Product[]>>> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const result = await getFeedProducts(user?.id);

    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error },
        { status: 500 },
      );
    }

    return NextResponse.json({ data: result.data ?? [], error: null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ data: null, error: msg }, { status: 500 });
  }
}

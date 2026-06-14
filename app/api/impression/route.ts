/**
 * app/api/impression/route.ts
 *
 * POST /api/impression
 *
 * Records that a product card was shown to the authenticated user.
 * Silently ignored if the user is not authenticated.
 *
 * Body:
 *   { product_id: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordImpression } from "@/lib/supabase/actions";
import type { ApiResponse } from "@/types/index";

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<{ recorded: boolean }>>> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Impressions only tracked for authenticated users
    if (!user) {
      return NextResponse.json({ data: { recorded: false }, error: null });
    }

    const body = (await req.json().catch(() => ({}))) as { product_id?: string };

    if (!body.product_id) {
      return NextResponse.json(
        { data: null, error: "product_id is required." },
        { status: 400 },
      );
    }

    const result = await recordImpression(user.id, body.product_id);

    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error },
        { status: 500 },
      );
    }

    return NextResponse.json({ data: { recorded: true }, error: null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ data: null, error: msg }, { status: 500 });
  }
}

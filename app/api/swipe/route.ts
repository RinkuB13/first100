/**
 * app/api/swipe/route.ts
 *
 * POST /api/swipe
 *
 * Records a swipe action for the authenticated user.
 * Returns 401 if not authenticated (frontend continues silently).
 *
 * Body:
 *   { product_id: string; action: "left" | "right" | "up" | "down" }
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordSwipe } from "@/lib/supabase/actions";
import type { SwipeAction, ApiResponse } from "@/types/index";

interface SwipeBody {
  product_id: string;
  action: SwipeAction;
}

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<{ recorded: boolean }>>> {
  try {
    // Auth check
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      // Not authenticated — return 401 but don't break the feed UI
      return NextResponse.json(
        { data: null, error: "Authentication required to record swipes." },
        { status: 401 },
      );
    }

    // Parse body
    const body = (await req.json().catch(() => ({}))) as Partial<SwipeBody>;
    const { product_id, action } = body;

    if (!product_id || !action) {
      return NextResponse.json(
        { data: null, error: "product_id and action are required." },
        { status: 400 },
      );
    }

    const validActions: SwipeAction[] = ["left", "right", "up", "down"];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { data: null, error: `Invalid action. Must be one of: ${validActions.join(", ")}` },
        { status: 400 },
      );
    }

    const result = await recordSwipe(user.id, product_id, action);

    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error },
        { status: 500 },
      );
    }

    console.log(`[api/swipe] ${action.toUpperCase()} — product: ${product_id}, user: ${user.id}`);
    return NextResponse.json({ data: { recorded: true }, error: null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ data: null, error: msg }, { status: 500 });
  }
}

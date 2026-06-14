/**
 * app/api/product/route.ts
 *
 * POST /api/product
 *
 * Creates a new product for the authenticated founder.
 * Requires a valid Supabase session (auth cookie).
 *
 * Body:
 *   {
 *     name:        string   // 2–60 chars
 *     tagline:     string   // 10–120 chars
 *     website_url: string   // must start with http(s)://
 *     image_url?:  string   // optional, must start with http(s)://
 *   }
 *
 * Returns the created Product row on success.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Product, ApiResponse } from "@/types/index";

interface ProductBody {
  name:        string;
  tagline:     string;
  website_url: string;
  image_url?:  string;
}

interface ValidationErrors {
  name?:        string;
  tagline?:     string;
  website_url?: string;
  image_url?:   string;
}

function validate(body: Partial<ProductBody>): ValidationErrors {
  const e: ValidationErrors = {};

  const name = body.name?.trim() ?? "";
  if (name.length < 2)   e.name = "At least 2 characters required.";
  if (name.length > 60)  e.name = "Maximum 60 characters.";

  const tagline = body.tagline?.trim() ?? "";
  if (tagline.length < 10)  e.tagline = "At least 10 characters required.";
  if (tagline.length > 120) e.tagline = "Maximum 120 characters.";

  const url = body.website_url?.trim() ?? "";
  if (!url)                           e.website_url = "Required.";
  else if (!/^https?:\/\/.+/.test(url)) e.website_url = "Must begin with https://";

  const img = body.image_url?.trim() ?? "";
  if (img && !/^https?:\/\/.+/.test(img)) e.image_url = "Must begin with https://";

  return e;
}

// ── Default placeholder image when none provided ──────────────────────────────
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop";

export async function POST(
  req: NextRequest,
): Promise<NextResponse<ApiResponse<Product>>> {
  try {
    const supabase = createClient();

    // ── Auth check ──────────────────────────────────────────────────────────
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "You must be signed in to submit a product." },
        { status: 401 },
      );
    }

    // ── Parse + validate body ───────────────────────────────────────────────
    const body = (await req.json().catch(() => ({}))) as Partial<ProductBody>;
    const errors = validate(body);

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { data: null, error: JSON.stringify(errors) },
        { status: 422 },
      );
    }

    const name        = body.name!.trim();
    const tagline     = body.tagline!.trim();
    const website_url = body.website_url!.trim();
    const image_url   = body.image_url?.trim() || DEFAULT_IMAGE;

    // ── Insert into products ────────────────────────────────────────────────
    const { data, error } = await supabase
      .from("products")
      .insert({
        name,
        tagline,
        website_url,
        image_url,
        founder_id: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error("[api/product] Insert failed:", error.message);
      return NextResponse.json(
        { data: null, error: error.message },
        { status: 500 },
      );
    }

    console.log(`[api/product] Created "${name}" by ${user.id}`);

    const product: Product = {
      id:          data.id,
      name:        data.name,
      tagline:     data.tagline,
      image_url:   data.image_url,
      website_url: data.website_url,
      founder_id:  data.founder_id,
      created_at:  data.created_at,
    };

    return NextResponse.json({ data: product, error: null }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[api/product] Unhandled:", msg);
    return NextResponse.json({ data: null, error: msg }, { status: 500 });
  }
}

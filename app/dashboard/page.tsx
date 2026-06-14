import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/server";
import { getFounderProducts } from "@/lib/supabase/actions";
import type { Product, ProductMetrics } from "@/types/index";

// ─── Stat row ──────────────────────────────────────────────────────────────────
function StatRow({
  label,
  value,
  sub,
  last,
}: {
  label: string;
  value: string | number;
  sub?: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-end justify-between py-5 ${!last ? "border-b border-zinc-100" : ""}`}
    >
      <div>
        <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-1">{label}</p>
        {sub && <p className="text-[10px] text-zinc-300">{sub}</p>}
      </div>
      <span className="font-serif text-3xl font-normal text-black tabular-nums">
        {value}
      </span>
    </div>
  );
}

// ─── Product section ───────────────────────────────────────────────────────────
function ProductSection({
  product,
  metrics,
}: {
  product: Product;
  metrics: ProductMetrics;
}) {
  const swipeTotal = metrics.right_swipes + metrics.left_swipes;
  const likeRate   = swipeTotal > 0
    ? Math.round((metrics.right_swipes / swipeTotal) * 100)
    : 0;
  const ctr        = metrics.impressions > 0
    ? ((metrics.click_count / metrics.impressions) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="mb-20">
      {/* Product header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12 items-start">
        <div className="aspect-[3/2] overflow-hidden bg-zinc-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="md:col-span-2 flex flex-col justify-between gap-6">
          <div>
            <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-3">
              Live — accepting swipes
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-normal leading-tight mb-3">
              {product.name}
            </h2>
            <p className="text-sm text-zinc-500 leading-relaxed max-w-sm">
              {product.tagline}
            </p>
          </div>
          <a
            href={product.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-editorial text-xs w-fit"
          >
            Visit site ↗
          </a>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20 border-t border-zinc-100">
        <div>
          <StatRow label="Impressions"  value={metrics.impressions}    sub="Cards shown to explorers" />
          <StatRow label="Right swipes" value={metrics.right_swipes}   sub="Expressed interest" />
          <StatRow label="Left swipes"  value={metrics.left_swipes}    sub="Passed" />
        </div>
        <div>
          <StatRow label="Waitlist joins"  value={metrics.waitlist_count} sub="High-intent signal" />
          <StatRow label="Site visits"     value={metrics.click_count}    sub="Clicked through" />
          <StatRow
            label="Like rate"
            value={`${likeRate}%`}
            sub="Right / (Right + Left)"
          />
          <StatRow
            label="Click-through"
            value={`${ctr}%`}
            sub="Visits / Impressions"
            last
          />
        </div>
      </div>

      {/* Score */}
      <div className="mt-10 pt-10 border-t border-zinc-100 flex items-end gap-6">
        <div>
          <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-1">
            Ranking score
          </p>
          <p className="text-[10px] text-zinc-300 max-w-xs">
            (waitlist × 5) + (visits × 3) + (likes × 1) − (passes × 1)
          </p>
        </div>
        <span className="font-serif text-6xl font-normal text-black ml-auto tabular-nums">
          {metrics.score}
        </span>
      </div>
    </div>
  );
}

// ─── Page (Server Component) ───────────────────────────────────────────────────
export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Require auth — redirect to login if not signed in
  if (!user) {
    redirect("/login");
  }

  // Fetch real products + metrics for this founder
  const result = await getFounderProducts(user.id);
  const products: (Product & ProductMetrics)[] = result.data ?? [];

  // Aggregate totals across all products
  const totals = products.reduce(
    (a, p) => ({
      impressions:    a.impressions    + p.impressions,
      right_swipes:   a.right_swipes   + p.right_swipes,
      left_swipes:    a.left_swipes    + p.left_swipes,
      waitlist_count: a.waitlist_count + p.waitlist_count,
      click_count:    a.click_count    + p.click_count,
      score:          a.score          + p.score,
    }),
    { impressions: 0, right_swipes: 0, left_swipes: 0, waitlist_count: 0, click_count: 0, score: 0 },
  );

  return (
    <div className="min-h-screen bg-white text-black">
      <Navbar />

      <div className="px-8 md:px-14 pt-14 pb-32 max-w-screen-xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-16">
          <div>
            <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
              Founder dashboard
            </p>
            <h1 className="font-serif text-5xl md:text-6xl font-normal leading-tight max-w-lg">
              Your products,
              <br />
              <em className="not-italic text-zinc-400">your signals.</em>
            </h1>
          </div>
          <Link href="/submit" className="btn-editorial text-xs mt-2">
            + Add product
          </Link>
        </div>

        {/* ── Overview totals ──────────────────────────────────────────────── */}
        {products.length > 0 && (
          <div className="border-t border-zinc-100 mb-20">
            <p className="text-[10px] tracking-editorial uppercase text-zinc-400 py-5">
              All products — totals
            </p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-x-8 gap-y-0 border-t border-zinc-100">
              {[
                { label: "Impressions",    value: totals.impressions    },
                { label: "Likes",          value: totals.right_swipes   },
                { label: "Waitlist joins", value: totals.waitlist_count },
                { label: "Site visits",    value: totals.click_count    },
                { label: "Total score",    value: totals.score          },
              ].map((item, i) => (
                <div
                  key={item.label}
                  className={`py-8 ${i > 0 ? "md:pl-8 md:border-l border-zinc-100" : ""}`}
                >
                  <p className="text-[9px] tracking-editorial uppercase text-zinc-400 mb-3">
                    {item.label}
                  </p>
                  <span className="font-serif text-4xl font-normal tabular-nums">
                    {item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Per-product breakdown ─────────────────────────────────────────── */}
        <div className="w-full h-px bg-zinc-100 mb-20" />

        {products.length === 0 ? (
          <div className="py-20">
            <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
              No products yet
            </p>
            <h2 className="font-serif text-4xl font-normal mb-8">
              Submit your first product.
            </h2>
            <Link href="/submit" className="btn-editorial text-xs">
              Submit a product →
            </Link>
          </div>
        ) : (
          products.map((product) => (
            <ProductSection
              key={product.id}
              product={product}
              metrics={product}
            />
          ))
        )}
      </div>
    </div>
  );
}

"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { SwipeCard, type SwipeDirection } from "@/components/SwipeCard";
import { MOCK_PRODUCTS } from "@/lib/mockProducts";
import { cn } from "@/lib/utils/cn";
import type { Product } from "@/types/index";

// ── Map direction → label ────────────────────────────────────────────────────
const LABELS: Record<SwipeDirection, string> = {
  right: "Liked",
  left:  "Passed",
  up:    "Waitlisted",
  down:  "Visiting",
};

const ACTIONS: { dir: SwipeDirection; label: string }[] = [
  { dir: "left",  label: "Pass"     },
  { dir: "down",  label: "Visit"    },
  { dir: "up",    label: "Waitlist" },
  { dir: "right", label: "Like"     },
];

// SwipeCard expects a MockProduct-compatible shape
function toCardProduct(p: Product) {
  return {
    id:          p.id,
    name:        p.name,
    tagline:     p.tagline,
    image_url:   p.image_url,
    website_url: p.website_url,
    category:    "",
  };
}

// Fire-and-forget — UI never waits on these
async function postSwipe(productId: string, action: SwipeDirection): Promise<void> {
  try {
    await fetch("/api/swipe", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ product_id: productId, action }),
    });
  } catch { /* network error — feed continues */ }
}

async function postImpression(productId: string): Promise<void> {
  try {
    await fetch("/api/impression", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ product_id: productId }),
    });
  } catch { /* network error — feed continues */ }
}

interface SwipeLog { name: string; direction: SwipeDirection }

export default function FeedPage() {
  const [products, setProducts]         = useState<Product[]>([]);
  const [loading, setLoading]           = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lastSwipe, setLastSwipe]       = useState<SwipeLog | null>(null);

  // Track which products we've already recorded impressions for
  const impressedRef = useRef<Set<string>>(new Set());

  // ── Load ranked feed ──────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function loadFeed() {
      try {
        const res  = await fetch("/api/feed");
        const json = await res.json() as { data: Product[] | null; error: string | null };

        if (!cancelled) {
          if (json.data && json.data.length > 0) {
            setProducts(json.data);
          } else {
            setProducts(mockFallback());
          }
        }
      } catch {
        if (!cancelled) setProducts(mockFallback());
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFeed();
    return () => { cancelled = true; };
  }, []);

  // ── Record impression when top card changes ───────────────────────────────
  useEffect(() => {
    const product = products[currentIndex];
    if (!product) return;
    if (impressedRef.current.has(product.id)) return;
    impressedRef.current.add(product.id);
    postImpression(product.id);
  }, [currentIndex, products]);

  const handleSwipe = useCallback(
    (direction: SwipeDirection) => {
      const product = products[currentIndex];
      if (!product) return;

      // Persist to Supabase (fire-and-forget)
      postSwipe(product.id, direction);

      if (direction === "down") {
        window.open(product.website_url, "_blank", "noopener,noreferrer");
      }

      setLastSwipe({ name: product.name, direction });
      setCurrentIndex((p) => p + 1);
    },
    [currentIndex, products],
  );

  const isDone = !loading && currentIndex >= products.length;

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center">
        <span className="text-[10px] tracking-[0.3em] uppercase text-white/30 animate-pulse">
          Loading
        </span>
      </div>
    );
  }

  // ── Done state ────────────────────────────────────────────────────────────
  if (isDone) {
    return (
      <div className="h-screen w-screen bg-white flex flex-col items-center justify-center px-8 text-center">
        <Link
          href="/"
          className="absolute top-7 left-8 text-[10px] tracking-[0.3em] uppercase hover:opacity-40 transition-opacity duration-400"
        >
          First100
        </Link>

        <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-10">
          — End of feed —
        </p>

        <h2 className="font-serif text-4xl md:text-5xl font-normal leading-tight mb-6 max-w-sm">
          You&apos;ve seen
          <br />
          everything.
        </h2>
        <p className="text-sm text-zinc-400 mb-14 max-w-xs leading-relaxed">
          {products.length} products reviewed. Come back tomorrow, or submit your own.
        </p>

        <div className="flex items-center gap-10">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setLastSwipe(null);
              impressedRef.current.clear();
            }}
            className="btn-editorial text-xs"
          >
            Start over
          </button>
          <Link href="/submit" className="btn-editorial text-xs">
            Submit a product →
          </Link>
        </div>
      </div>
    );
  }

  // ── Feed ──────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-screen bg-black overflow-hidden flex flex-col">

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-7 pt-6 pb-4 bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
        <Link
          href="/"
          className="pointer-events-auto text-[10px] tracking-[0.3em] uppercase text-white/50 hover:text-white transition-colors duration-400"
        >
          First100
        </Link>

        {/* Progress dots */}
        <div className="flex items-center gap-1">
          {products.map((_, i) => (
            <div
              key={i}
              className={cn(
                "rounded-full transition-all duration-600",
                i < currentIndex
                  ? "w-1 h-1 bg-white/20"
                  : i === currentIndex
                  ? "w-3 h-1 bg-white/70"
                  : "w-1 h-1 bg-white/20",
              )}
            />
          ))}
        </div>

        <span className="text-[10px] tracking-editorial uppercase text-white/30">
          {currentIndex + 1} / {products.length}
        </span>
      </div>

      {/* Card stack */}
      <div className="flex-1 relative">
        {[2, 1, 0].map((offset) => {
          const idx = currentIndex + offset;
          if (idx >= products.length) return null;
          return (
            <SwipeCard
              key={products[idx].id}
              product={toCardProduct(products[idx])}
              onSwipe={offset === 0 ? handleSwipe : () => {}}
              isTop={offset === 0}
              stackIndex={offset}
            />
          );
        })}
      </div>

      {/* Bottom tray */}
      <div className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none">
        {lastSwipe && (
          <div key={lastSwipe.name} className="flex justify-center mb-4 animate-fade-in">
            <span className="text-[9px] tracking-[0.2em] uppercase text-white/30">
              {LABELS[lastSwipe.direction]} · {lastSwipe.name}
            </span>
          </div>
        )}

        <div className="pb-8 px-7 flex items-center justify-between pointer-events-auto">
          {ACTIONS.map(({ dir, label }) => (
            <button
              key={dir}
              onClick={() => handleSwipe(dir)}
              className="text-[9px] tracking-[0.2em] uppercase text-white/35 hover:text-white/80 transition-opacity duration-400"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Mock fallback (DB empty or unavailable) ───────────────────────────────────
function mockFallback(): Product[] {
  return MOCK_PRODUCTS.map((m) => ({
    id:          m.id,
    name:        m.name,
    tagline:     m.tagline,
    image_url:   m.image_url,
    website_url: m.website_url,
    founder_id:  "",
    created_at:  new Date().toISOString(),
  }));
}

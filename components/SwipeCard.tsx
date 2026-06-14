"use client";

import { useState } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useAnimation,
  type PanInfo,
  type Target,
  type Transition,
} from "framer-motion";
import type { MockProduct } from "@/lib/mockProducts";

export type SwipeDirection = "left" | "right" | "up" | "down";

interface SwipeCardProps {
  product: MockProduct;
  onSwipe: (direction: SwipeDirection) => void;
  isTop: boolean;
  stackIndex: number; // 0 = front, 1 = one behind, 2 = two behind
}

const OFFSET_THRESHOLD  = 75;
const VELOCITY_THRESHOLD = 380;

const EXIT_TRANSITION: Transition = { duration: 0.38, ease: [0.32, 0, 0.67, 0] };

const EXIT: Record<SwipeDirection, Target & { transition: Transition }> = {
  left:  { x: -700, y: 60,   rotate: -18, opacity: 0, transition: EXIT_TRANSITION },
  right: { x: 700,  y: 60,   rotate: 18,  opacity: 0, transition: EXIT_TRANSITION },
  up:    { y: -700, x: 0,    rotate: 0,   opacity: 0, transition: EXIT_TRANSITION },
  down:  { y: 700,  x: 0,    rotate: 0,   opacity: 0, transition: EXIT_TRANSITION },
};

function detectDirection(info: PanInfo): SwipeDirection | null {
  const { offset, velocity } = info;
  const absX = Math.abs(offset.x);
  const absY = Math.abs(offset.y);

  if (absX > absY) {
    if (offset.x < -OFFSET_THRESHOLD  || velocity.x < -VELOCITY_THRESHOLD) return "left";
    if (offset.x >  OFFSET_THRESHOLD  || velocity.x >  VELOCITY_THRESHOLD) return "right";
  } else {
    if (offset.y < -OFFSET_THRESHOLD  || velocity.y < -VELOCITY_THRESHOLD) return "up";
    if (offset.y >  OFFSET_THRESHOLD  || velocity.y >  VELOCITY_THRESHOLD) return "down";
  }
  return null;
}

export function SwipeCard({ product, onSwipe, isTop, stackIndex }: SwipeCardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const controls = useAnimation();

  // Subtle rotation — less aggressive than SaaS swipe
  const rotate = useTransform(x, [-240, 0, 240], [-8, 0, 8]);

  // Direction label opacities
  const passOpacity     = useTransform(x, [-130, -20], [1, 0]);
  const likeOpacity     = useTransform(x, [20,   130], [0, 1]);
  const waitlistOpacity = useTransform(y, [-130, -20], [1, 0]);
  const visitOpacity    = useTransform(y, [20,   130], [0, 1]);

  const [exiting, setExiting] = useState(false);

  // Stack visual: each card slightly recessed
  const stackScale = 1 - stackIndex * 0.032;
  const stackY     = stackIndex * 9;

  const handleDragEnd = async (_: unknown, info: PanInfo) => {
    const dir = detectDirection(info);
    if (!dir) {
      controls.start({
        x: 0, y: 0, rotate: 0,
        transition: { type: "spring", stiffness: 350, damping: 28 },
      });
      return;
    }
    setExiting(true);
    await controls.start(EXIT[dir]);
    onSwipe(dir);
  };

  return (
    <motion.div
      className="absolute inset-0"
      style={{
        x:      isTop ? x : 0,
        y:      isTop ? y : stackY,
        rotate: isTop ? rotate : 0,
        scale:  stackScale,
        zIndex: 20 - stackIndex,
      }}
      animate={controls}
      drag={isTop && !exiting ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.88}
      onDragEnd={handleDragEnd}
    >
      {/* ── Full-bleed card — no border, no radius ───────────────── */}
      <div className="relative w-full h-full overflow-hidden bg-zinc-100 select-none">

        {/* Product image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />

        {/* Gradient — subtle, only bottom third */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />

        {/* ── Editorial direction labels — minimal text only ───────── */}
        {isTop && (
          <>
            {/* PASS — bottom left, appears on left drag */}
            <motion.span
              style={{ opacity: passOpacity }}
              className="absolute bottom-24 left-7 text-[10px] tracking-[0.22em] uppercase text-white/90 pointer-events-none"
            >
              Pass
            </motion.span>

            {/* LIKE — bottom right, appears on right drag */}
            <motion.span
              style={{ opacity: likeOpacity }}
              className="absolute bottom-24 right-7 text-[10px] tracking-[0.22em] uppercase text-white/90 pointer-events-none"
            >
              Like
            </motion.span>

            {/* WAITLIST — top center, appears on upward drag */}
            <motion.span
              style={{ opacity: waitlistOpacity }}
              className="absolute top-10 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.22em] uppercase text-white/90 pointer-events-none"
            >
              Waitlist
            </motion.span>

            {/* VISIT — bottom center, appears on downward drag */}
            <motion.span
              style={{ opacity: visitOpacity }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.22em] uppercase text-white/90 pointer-events-none"
            >
              Visit
            </motion.span>
          </>
        )}

        {/* ── Product info — bottom aligned ────────────────────────── */}
        <div className="absolute bottom-0 left-0 right-0 px-7 pb-8 pointer-events-none">
          <p className="text-[9px] tracking-[0.22em] uppercase text-white/50 mb-2">
            {product.category}
          </p>
          <h2 className="font-serif text-2xl font-normal text-white leading-tight mb-1.5">
            {product.name}
          </h2>
          <p className="text-xs text-white/65 leading-relaxed max-w-xs">
            {product.tagline}
          </p>
          {product.website_url && (
            <a
              href={product.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto inline-block mt-3 text-[9px] tracking-[0.22em] uppercase text-white/40 border-b border-white/30 pb-px hover:text-white/80 hover:border-white/60 transition-colors duration-400"
              onClick={(e) => {
                e.stopPropagation();
                console.log(`[First100] Visit: ${product.website_url}`);
              }}
            >
              {product.website_url.replace(/^https?:\/\/(www\.)?/, "")} ↗
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}

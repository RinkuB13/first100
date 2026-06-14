// ─── User ─────────────────────────────────────────────────────────────────────

export type UserRole = "founder" | "explorer";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name?: string;
  avatar_url?: string;
  created_at: string;
}

// ─── Product ──────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  tagline: string;
  image_url: string;
  website_url: string;
  founder_id: string;
  created_at: string;
  // Computed score fields (joined from analytics view)
  score?: number;
  right_swipes?: number;
  left_swipes?: number;
  waitlist_count?: number;
  click_count?: number;
  impression_count?: number;
}

// ─── Swipe ────────────────────────────────────────────────────────────────────

export type SwipeAction = "left" | "right" | "up" | "down";

export interface Swipe {
  id: string;
  user_id: string;
  product_id: string;
  action: SwipeAction;
  created_at: string;
}

// ─── Waitlist ─────────────────────────────────────────────────────────────────

export interface WaitlistJoin {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

// ─── Dashboard metrics (computed) ────────────────────────────────────────────

export interface ProductMetrics {
  product_id: string;
  impressions: number;
  right_swipes: number;
  left_swipes: number;
  waitlist_count: number;
  click_count: number;
  score: number;
}

// ─── API response shapes ─────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

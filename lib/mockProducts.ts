export interface MockProduct {
  id: string;
  name: string;
  tagline: string;
  image_url: string;
  website_url: string;
  category: string;
}

export const MOCK_PRODUCTS: MockProduct[] = [
  {
    id: "1",
    name: "SnapNote",
    tagline: "Capture ideas instantly — no login, no friction.",
    image_url: "https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop",
    website_url: "https://snapnote.app",
    category: "Productivity",
  },
  {
    id: "2",
    name: "DailyFlow",
    tagline: "The habit tracker that gets out of your way.",
    image_url: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800&auto=format&fit=crop",
    website_url: "https://dailyflow.app",
    category: "Health",
  },
  {
    id: "3",
    name: "Focusly",
    tagline: "Deep work sessions with built-in accountability.",
    image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop",
    website_url: "https://focusly.app",
    category: "Productivity",
  },
  {
    id: "4",
    name: "LaunchList",
    tagline: "Build and monetize your waitlist before you launch.",
    image_url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop",
    website_url: "https://launchlist.co",
    category: "Marketing",
  },
  {
    id: "5",
    name: "MealPlan",
    tagline: "Your personal meal planner, powered by your fridge.",
    image_url: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&auto=format&fit=crop",
    website_url: "https://mealplan.app",
    category: "Health",
  },
  {
    id: "6",
    name: "CodeReview",
    tagline: "Instant code reviews in your terminal. No setup required.",
    image_url: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&auto=format&fit=crop",
    website_url: "https://codereview.dev",
    category: "Developer Tools",
  },
  {
    id: "7",
    name: "DesignDrop",
    tagline: "Unlimited design requests for $99/mo. Pause anytime.",
    image_url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&auto=format&fit=crop",
    website_url: "https://designdrop.co",
    category: "Design",
  },
  {
    id: "8",
    name: "PitchDeck",
    tagline: "Turn your idea into an investor deck in 5 minutes.",
    image_url: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800&auto=format&fit=crop",
    website_url: "https://pitchdeck.io",
    category: "Business",
  },
];

// Mock dashboard metrics per product
export interface MockMetrics {
  product_id: string;
  impressions: number;
  right_swipes: number;
  left_swipes: number;
  waitlist_count: number;
  click_count: number;
  score: number;
}

export const MOCK_FOUNDER_PRODUCTS = MOCK_PRODUCTS.slice(0, 2);

export const MOCK_METRICS: MockMetrics[] = [
  {
    product_id: "1",
    impressions: 342,
    right_swipes: 127,
    left_swipes: 89,
    waitlist_count: 61,
    click_count: 48,
    score: 61 * 5 + 48 * 3 + 127 - 89, // 594
  },
  {
    product_id: "2",
    impressions: 218,
    right_swipes: 74,
    left_swipes: 112,
    waitlist_count: 29,
    click_count: 31,
    score: 29 * 5 + 31 * 3 + 74 - 112, // 310
  },
];

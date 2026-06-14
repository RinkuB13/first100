import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      // ── Typography ────────────────────────────────────────────────
      fontFamily: {
        sans:  ["var(--font-sans)",  ...defaultTheme.fontFamily.sans],
        serif: ["var(--font-serif)", ...defaultTheme.fontFamily.serif],
      },
      // ── Letter spacing ────────────────────────────────────────────
      letterSpacing: {
        editorial: "0.18em",
        wide:      "0.12em",
        widest:    "0.24em",
      },
      // ── Custom spacing for luxury whitespace ─────────────────────
      spacing: {
        "18":  "4.5rem",
        "22":  "5.5rem",
        "30":  "7.5rem",
        "36":  "9rem",
        "44":  "11rem",
        "52":  "13rem",
        "60":  "15rem",
        "72":  "18rem",
        "80":  "20rem",
        "96":  "24rem",
        "112": "28rem",
        "128": "32rem",
      },
      // ── Transition durations ─────────────────────────────────────
      transitionDuration: {
        "400":  "400ms",
        "600":  "600ms",
        "800":  "800ms",
        "1000": "1000ms",
      },
      // ── Keyframes for swipe card only ─────────────────────────────
      keyframes: {
        "fade-in": {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;

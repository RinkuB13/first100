"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<"founder" | "explorer" | null>(null);

  const handleGoogleLogin = () => {
    setLoading(true);
    console.log("[First100] Google login (mock) — role:", role);
    setTimeout(() => setLoading(false), 1400);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Minimal top bar */}
      <div className="px-8 md:px-14 py-7 flex items-center justify-between">
        <Link
          href="/"
          className="text-[10px] tracking-[0.3em] uppercase hover:opacity-40 transition-opacity duration-400"
        >
          First100
        </Link>
        <Link
          href="/feed"
          className="text-[10px] tracking-editorial uppercase text-zinc-400 hover:text-black transition-colors duration-400"
        >
          Browse without signing in →
        </Link>
      </div>

      {/* Center content */}
      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-xs">
          <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
            Sign in
          </p>

          <h1 className="font-serif text-3xl font-normal mb-12 leading-tight">
            Welcome to
            <br />
            First100.
          </h1>

          {/* Role selector */}
          <div className="mb-10">
            <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-4">
              I am a —
            </p>
            <div className="flex gap-6">
              {(["founder", "explorer"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`text-sm transition-all duration-400 ${
                    role === r
                      ? "text-black border-b border-black pb-px"
                      : "text-zinc-400 hover:text-black"
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Google sign in */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-between py-4 border-t border-b border-zinc-100 hover:border-zinc-300 transition-colors duration-400 group"
          >
            <div className="flex items-center gap-3">
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span className="text-xs text-zinc-600 group-hover:text-black transition-colors duration-400">
                {loading ? "Signing in…" : "Continue with Google"}
              </span>
            </div>
            {loading ? (
              <div className="w-3 h-3 border border-zinc-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="text-zinc-300 text-xs group-hover:text-zinc-600 transition-colors duration-400">↗</span>
            )}
          </button>

          <p className="text-[10px] text-zinc-300 mt-8 leading-relaxed">
            By signing in you agree to our terms and privacy policy.
          </p>
        </div>
      </div>
    </div>
  );
}

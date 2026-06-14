"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { href: "/feed",      label: "Discover" },
  { href: "/submit",    label: "Submit" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login",     label: "Sign in" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="w-full py-7 px-8 md:px-14 flex items-center justify-between">
      {/* Wordmark */}
      <Link
        href="/"
        className="text-[11px] tracking-[0.3em] uppercase font-sans font-medium hover:opacity-40 transition-opacity duration-400"
      >
        First100
      </Link>

      {/* Nav links */}
      <nav className="flex items-center gap-8">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "text-[10px] tracking-editorial uppercase font-sans transition-opacity duration-400",
              pathname === link.href
                ? "opacity-100 border-b border-black pb-px"
                : "opacity-40 hover:opacity-100",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

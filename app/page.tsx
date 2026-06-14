import Link from "next/link";
import { Navbar } from "@/components/Navbar";

// ─── Editorial section label ───────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
      {children}
    </p>
  );
}

// ─── Thin full-width divider ───────────────────────────────────────────────────
function Divider() {
  return <div className="w-full h-px bg-zinc-100 my-20 md:my-28" />;
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-black">
      <Navbar />

      {/* ── Hero ───────────────────────────────────────────────────── */}
      <section className="px-8 md:px-14 pt-20 md:pt-28 pb-28 md:pb-40 max-w-screen-xl mx-auto">
        <div className="max-w-3xl">
          <SectionLabel>Est. 2024 — Product Discovery</SectionLabel>

          <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl font-normal leading-[1.04] tracking-tight mb-10">
            The fastest way
            <br />
            to your first{" "}
            <em className="not-italic text-zinc-400">100 users.</em>
          </h1>

          <p className="text-base text-zinc-500 leading-relaxed max-w-md mb-14">
            Submit your product. Get discovered by real people.
            Understand — with clarity — whether anyone cares.
          </p>

          <div className="flex items-center gap-10">
            <Link href="/submit" className="btn-editorial text-xs">
              Submit a Product
            </Link>
            <Link href="/feed" className="btn-editorial text-xs">
              Start Swiping
            </Link>
          </div>
        </div>
      </section>

      <Divider />

      {/* ── How it works ──────────────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-28 md:pb-40 max-w-screen-xl mx-auto">
        <SectionLabel>How it works</SectionLabel>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
          {[
            {
              n: "01",
              title: "Submit",
              body: "Add your product name, tagline, and a link. It takes under two minutes.",
            },
            {
              n: "02",
              title: "Get discovered",
              body: "Real explorers swipe through products. Genuine people, genuine reactions.",
            },
            {
              n: "03",
              title: "See who cares",
              body: "Your dashboard shows interest signals: swipes, waitlist joins, click-throughs.",
            },
          ].map((step, i) => (
            <div
              key={step.n}
              className={`py-10 pr-12 ${i > 0 ? "md:pl-12 md:border-l border-zinc-100" : ""}`}
            >
              <p className="font-serif text-5xl text-zinc-100 mb-6 leading-none">{step.n}</p>
              <h3 className="font-serif text-xl font-normal mb-3">{step.title}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <Divider />

      {/* ── The four signals ──────────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-28 md:pb-40 max-w-screen-xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-0 items-start">
          <div>
            <SectionLabel>The signals</SectionLabel>
            <h2 className="font-serif text-4xl md:text-5xl font-normal leading-tight mb-6">
              Four ways to
              <br />
              express intent.
            </h2>
            <p className="text-sm text-zinc-500 leading-relaxed max-w-sm">
              Every swipe captures a different degree of interest.
              Together they give founders a clear picture of demand.
            </p>
          </div>

          <div className="mt-12 md:mt-0 space-y-0">
            {[
              { dir: "→", label: "Interested",    desc: "Swipe right — mild positive signal." },
              { dir: "←", label: "Not for me",    desc: "Swipe left — honest, no-noise data." },
              { dir: "↑", label: "Join waitlist", desc: "Swipe up — high-intent signal, weighted ×5." },
              { dir: "↓", label: "Visit site",    desc: "Swipe down — opens the product URL directly." },
            ].map((item, i) => (
              <div
                key={item.dir}
                className={`flex items-start gap-8 py-7 ${i < 3 ? "border-b border-zinc-100" : ""}`}
              >
                <span className="font-serif text-2xl text-zinc-300 w-6 shrink-0 mt-0.5">
                  {item.dir}
                </span>
                <div>
                  <p className="text-sm font-medium mb-1">{item.label}</p>
                  <p className="text-xs text-zinc-500 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Divider />

      {/* ── Editorial pull quote ───────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-28 md:pb-40 max-w-screen-xl mx-auto text-center">
        <blockquote className="font-serif text-3xl md:text-5xl font-normal italic text-zinc-300 max-w-3xl mx-auto leading-tight">
          &ldquo;Not more followers.
          <br />
          Real intent.&rdquo;
        </blockquote>
      </section>

      <Divider />

      {/* ── Final CTA ─────────────────────────────────────────────── */}
      <section className="px-8 md:px-14 pb-32 md:pb-44 max-w-screen-xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-10">
          <h2 className="font-serif text-4xl md:text-6xl font-normal leading-tight max-w-xl">
            Ready to find
            <br />
            your first 100?
          </h2>
          <Link href="/submit" className="btn-editorial text-xs mb-1">
            Submit your product →
          </Link>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────── */}
      <footer className="border-t border-zinc-100 px-8 md:px-14 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <span className="text-[10px] tracking-[0.3em] uppercase">First100</span>
        <span className="text-[10px] text-zinc-400">© {new Date().getFullYear()}</span>
        <div className="flex gap-8">
          {[
            { href: "/feed",   label: "Discover" },
            { href: "/submit", label: "Submit" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[10px] tracking-editorial uppercase text-zinc-400 hover:text-black transition-colors duration-400"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}

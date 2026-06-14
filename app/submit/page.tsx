"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductCard } from "@/components/ProductCard";
import type { MockProduct } from "@/lib/mockProducts";

interface FormState {
  name: string;
  tagline: string;
  website_url: string;
  image_url: string;
}

const EMPTY: FormState = { name: "", tagline: "", website_url: "", image_url: "" };

type UIState = "idle" | "submitting" | "success" | "auth_required";

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="text-[10px] text-zinc-400 mt-2">{msg}</p>;
}

export default function SubmitPage() {
  const [form, setForm]     = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [ui, setUi]         = useState<UIState>("idle");

  const set = (field: keyof FormState, value: string) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined }));
  };

  const validate = (): boolean => {
    const e: Partial<FormState> = {};
    if (!form.name.trim() || form.name.trim().length < 2)
      e.name = "At least 2 characters required.";
    if (!form.tagline.trim() || form.tagline.trim().length < 10)
      e.tagline = "At least 10 characters required.";
    if (!form.website_url.trim())
      e.website_url = "Required.";
    else if (!/^https?:\/\/.+/.test(form.website_url))
      e.website_url = "Must begin with https://";
    if (form.image_url && !/^https?:\/\/.+/.test(form.image_url))
      e.image_url = "Must begin with https://";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setUi("submitting");

    try {
      const res  = await fetch("/api/product", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(form),
      });

      if (res.status === 401) {
        setUi("auth_required");
        return;
      }

      const json = await res.json() as { data: unknown; error: string | null };

      if (!res.ok || json.error) {
        // Parse field-level errors if present (422), otherwise show generic
        try {
          const fieldErrors = JSON.parse(json.error ?? "{}") as Partial<FormState>;
          setErrors(fieldErrors);
        } catch {
          setErrors({ name: json.error ?? "Something went wrong. Please try again." });
        }
        setUi("idle");
        return;
      }

      setUi("success");
    } catch {
      setErrors({ name: "Network error. Please try again." });
      setUi("idle");
    }
  };

  const preview: MockProduct = {
    id: "preview",
    name:        form.name        || "Your Product",
    tagline:     form.tagline     || "Your tagline appears here.",
    image_url:   form.image_url   || "",
    website_url: form.website_url || "#",
    category:    "Product",
  };

  // ── Auth required ─────────────────────────────────────────────────────────
  if (ui === "auth_required") {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="px-8 md:px-14 pt-24 pb-32 max-w-screen-xl mx-auto">
          <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
            Sign in required
          </p>
          <h1 className="font-serif text-4xl md:text-5xl font-normal leading-tight mb-8 max-w-xl">
            Founders must
            <br />
            <em className="not-italic text-zinc-400">sign in first.</em>
          </h1>
          <p className="text-sm text-zinc-500 mb-14 max-w-sm leading-relaxed">
            Create a free account to submit your product and track engagement signals.
          </p>
          <div className="flex items-center gap-10">
            <Link href="/login" className="btn-editorial text-xs">
              Sign in →
            </Link>
            <button
              onClick={() => setUi("idle")}
              className="btn-editorial text-xs"
            >
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (ui === "success") {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="px-8 md:px-14 pt-24 pb-32 max-w-screen-xl mx-auto">
          <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
            Submitted
          </p>
          <h1 className="font-serif text-5xl md:text-6xl font-normal leading-tight mb-8 max-w-xl">
            {form.name} is
            <br />
            <em className="not-italic text-zinc-400">now live.</em>
          </h1>
          <p className="text-sm text-zinc-500 mb-14 max-w-sm leading-relaxed">
            Your product is visible in the discovery feed.
            Explorers will start swiping on it shortly.
          </p>
          <div className="flex items-center gap-10">
            <Link href="/dashboard" className="btn-editorial text-xs">
              View Dashboard
            </Link>
            <button
              onClick={() => { setForm(EMPTY); setErrors({}); setUi("idle"); }}
              className="btn-editorial text-xs"
            >
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Form ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="px-8 md:px-14 pt-14 pb-32 max-w-screen-xl mx-auto">
        <p className="text-[10px] tracking-editorial uppercase text-zinc-400 mb-8">
          Submit a product
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-24 gap-y-16 items-start">
          {/* ── Form ────────────────────────────────────────────────── */}
          <div>
            <h1 className="font-serif text-4xl md:text-5xl font-normal leading-tight mb-14">
              Tell us about
              <br />
              your product.
            </h1>

            <form onSubmit={handleSubmit} noValidate className="space-y-10">
              <div>
                <Label htmlFor="name">Product name</Label>
                <Input
                  id="name"
                  placeholder="e.g. SnapNote"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  maxLength={60}
                />
                <FieldError msg={errors.name} />
                <p className="text-[10px] text-zinc-300 mt-2">{form.name.length} / 60</p>
              </div>

              <div>
                <Label htmlFor="tagline">Tagline</Label>
                <Input
                  id="tagline"
                  placeholder="One sentence. What does it do?"
                  value={form.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  maxLength={120}
                />
                <FieldError msg={errors.tagline} />
                <p className="text-[10px] text-zinc-300 mt-2">{form.tagline.length} / 120</p>
              </div>

              <div>
                <Label htmlFor="website_url">Website URL</Label>
                <Input
                  id="website_url"
                  type="url"
                  placeholder="https://yourproduct.com"
                  value={form.website_url}
                  onChange={(e) => set("website_url", e.target.value)}
                />
                <FieldError msg={errors.website_url} />
              </div>

              <div>
                <Label htmlFor="image_url">
                  Image URL{" "}
                  <span className="normal-case tracking-normal text-zinc-300">— optional</span>
                </Label>
                <Input
                  id="image_url"
                  type="url"
                  placeholder="https://images.unsplash.com/…"
                  value={form.image_url}
                  onChange={(e) => set("image_url", e.target.value)}
                />
                <FieldError msg={errors.image_url} />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={ui === "submitting"}
                  className="btn-editorial text-xs"
                >
                  {ui === "submitting" ? "Submitting…" : "Submit product →"}
                </button>
              </div>
            </form>
          </div>

          {/* ── Live preview ─────────────────────────────────────────── */}
          <div className="hidden lg:block pt-24">
            <p className="text-[10px] tracking-editorial uppercase text-zinc-300 mb-6">
              Preview
            </p>
            <ProductCard product={preview} preview className="max-w-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

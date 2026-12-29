import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  BookOpen,
  Library,
  ShieldCheck,
  Sparkles,
  Globe,
  Clock,
  MapPin,
  Mail,
  ArrowRight,
  HeartHandshake,
} from "lucide-react";

async function AboutContent() {
  await connection();
  const supabase = await createClient();

  const [
    { count: booksCount },
    { count: categoriesCount },
    { count: authorsCount },
    { data: settings },
  ] = await Promise.all([
    supabase.from("books").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("categories").select("*", { count: "exact", head: true }),
    supabase.from("authors").select("*", { count: "exact", head: true }),
    supabase.from("store_settings").select("*").eq("id", 1).single(),
  ]);

  return (
    <div className="bg-white">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-14">
        {/* Hero */}
        <section className="relative overflow-hidden clay-surface p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#0095D9]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#D91B5C]/10 blur-3xl" />

          <div className="lg:col-span-8 space-y-5 relative">
            <span className="clay-pill inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold text-[#0A66A6]">
              <Sparkles className="w-3.5 h-3.5 text-[#D91B5C]" />
              About {settings?.store_name || "Gulzar Books"}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#141414] leading-tight">
              A modern home for readers, scholars, and community libraries.
            </h1>
            <p className="text-zinc-600 text-base sm:text-lg leading-relaxed max-w-2xl">
              Gulzar Books brings together an independent retail bookstore, licensed digital publishing, and a neighborhood lending library — designed so every reader can discover, own, or borrow books with clarity and trust.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/books" className="clay-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold">
                Explore the Catalog
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/contact" className="clay-pill inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0A66A6]">
                Contact &amp; Hours
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center relative">
            <div className="clay-card p-8 w-full text-center space-y-4">
              <img
                src="/gulzar-logo.png"
                alt="Gulzar Books"
                className="h-32 w-auto mx-auto mix-blend-multiply"
              />
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-100">
                <div>
                  <div className="text-xl font-bold text-[#0A66A6]">{booksCount ?? 0}</div>
                  <div className="text-[11px] text-zinc-500">Titles</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#D91B5C]">{categoriesCount ?? 0}</div>
                  <div className="text-[11px] text-zinc-500">Categories</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#65A30D]">{authorsCount ?? 0}</div>
                  <div className="text-[11px] text-zinc-500">Authors</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Pillars */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0095D9]">
              Our Mission
            </div>
            <h2 className="font-serif text-3xl font-semibold text-[#141414]">
              Three Ways We Serve Every Reader
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="clay-card p-7 space-y-3 border border-sky-100">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#0095D9] flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#141414]">Curated Print Editions</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Every hardcover and paperback is individually cataloged with verified ISBNs, live stock tracking, and careful packaging for shipping or in-store pickup.
              </p>
            </div>

            <div className="clay-card p-7 space-y-3 border border-rose-100">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#141414]">Licensed Digital Library</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Purchase PDF and EPUB editions and access them anytime from your personal Digital Library with secure, time-limited private links.
              </p>
            </div>

            <div className="clay-card p-7 space-y-3 border border-lime-100">
              <div className="w-12 h-12 rounded-2xl bg-lime-50 text-[#65A30D] flex items-center justify-center">
                <Library className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#141414]">Community Lending Desk</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Borrow physical books through our reservation queue, check due dates in your account, and renew eligible loans without friction.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="clay-surface p-8 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#F15A24]">
                Transparent Experience
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414] mt-1">
                Built for Clarity from Discovery to Delivery
              </h2>
            </div>
            <Link href="/policies" className="text-sm font-semibold text-[#0A66A6] hover:underline">
              Read store policies →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: "01", title: "Search & Compare", desc: "Filter by language, format, category, and real-time stock or lending availability.", color: "text-[#0095D9]" },
              { step: "02", title: "Flexible Checkout", desc: "Combine print and digital titles with transparent server-verified pricing and promotions.", color: "text-[#D91B5C]" },
              { step: "03", title: "Official Documents", desc: "Download numbered PDF invoices, payment receipts, and refund confirmations anytime.", color: "text-[#65A30D]" },
              { step: "04", title: "Dedicated Support", desc: "Open support tickets directly from your account and trace every order milestone.", color: "text-[#F15A24]" },
            ].map((item) => (
              <div key={item.step} className="clay-card p-5 space-y-2">
                <div className={`text-2xl font-bold font-mono ${item.color}`}>{item.step}</div>
                <h3 className="font-serif text-lg font-semibold text-[#141414]">{item.title}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Store Details */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="clay-card p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 text-[#0A66A6] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-zinc-500">Store Location</div>
              <div className="text-sm font-semibold text-[#141414] mt-1">
                {settings?.store_address || "Main Store Desk, Gulzar Books"}
              </div>
            </div>
          </div>

          <div className="clay-card p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-[#F15A24] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-zinc-500">Opening Hours</div>
              <div className="text-sm font-semibold text-[#141414] mt-1">
                {settings?.opening_hours || "Sat–Thu 9:00 AM – 6:00 PM"}
              </div>
            </div>
          </div>

          <div className="clay-card p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-zinc-500">Reader Support</div>
              <div className="text-sm font-semibold text-[#141414] mt-1">
                {settings?.support_email || "support@gulzarbooks.com"}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="clay-surface p-8 text-center space-y-3 bg-gradient-to-r from-sky-50/60 via-white to-rose-50/60">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A66A6]">
            <Globe className="w-4 h-4 text-[#0095D9]" />
            <HeartHandshake className="w-4 h-4 text-[#D91B5C]" />
            <span>Multilingual &amp; Community Focused</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414]">
            Ready to find your next great read?
          </h2>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link href="/books" className="clay-btn-primary px-6 py-3 text-sm font-semibold">
              Browse All Books
            </Link>
            <Link href="/register" className="clay-pill px-6 py-3 text-sm font-semibold text-[#141414]">
              Create Free Reader Account
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="w-full max-w-[1600px] mx-auto px-4 py-12 text-sm text-zinc-500">Loading about page...</div>}>
      <AboutContent />
    </Suspense>
  );
}

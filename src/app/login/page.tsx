"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  Library,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    await fetch("/api/cart/merge", { method: "POST" }).catch(() => {});
    router.push("/account");
    router.refresh();
  }

  return (
    <div className="bg-gradient-to-b from-sky-50/70 via-white to-white md:bg-white min-h-[calc(100vh-140px)] flex items-start md:items-center py-4 sm:py-10 pb-24 md:pb-10">
      <div className="w-full max-w-[1400px] mx-auto px-3.5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Brand Showcase */}
        <div className="hidden lg:block lg:col-span-6">
          <div className="clay-surface p-10 relative overflow-hidden space-y-8">
            <div className="pointer-events-none absolute -top-20 -left-20 w-64 h-64 rounded-full bg-[#0095D9]/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-[#D91B5C]/10 blur-3xl" />

            <div className="relative flex items-center gap-4">
              <img src="/gulzar-logo.png" alt="Gulzar Books" className="h-24 w-auto mix-blend-multiply" />
            </div>

            <div className="relative space-y-3">
              <h2 className="font-serif text-3xl font-semibold text-[#141414] leading-snug">
                Your personal reading room, library desk, and order hub.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-md">
                Sign in to access purchased PDF &amp; EPUB editions, track deliveries, download official receipts, and borrow physical books.
              </p>
            </div>

            <div className="relative space-y-3">
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-[#0095D9] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">Instant Digital Library</div>
                  <div className="text-xs text-zinc-500">Download licensed PDF &amp; EPUB books anytime.</div>
                </div>
              </div>
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-lime-50 text-[#65A30D] flex items-center justify-center shrink-0">
                  <Library className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">1–2 Week Home Borrowing</div>
                  <div className="text-xs text-zinc-500">Verify student KYC once and borrow physical titles.</div>
                </div>
              </div>
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">Protected Reader Account</div>
                  <div className="text-xs text-zinc-500">Private R2 documents and full order history.</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Claymorphism Sign In Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 sm:p-10 shadow-[0_14px_40px_rgba(15,23,42,0.07)] border border-slate-100/90 space-y-5 sm:space-y-6">
            {/* Mode Switcher */}
            <div className="rounded-full bg-slate-100 p-1 grid grid-cols-2 gap-1">
              <span className="clay-btn-primary py-2.5 text-center text-xs font-bold">
                Sign In
              </span>
              <Link
                href="/register"
                className="py-2.5 text-center text-xs font-bold text-slate-600 hover:text-[#0A66A6]"
              >
                Create Account
              </Link>
            </div>

            <div className="text-center space-y-1">
              <div className="lg:hidden w-12 h-12 rounded-2xl bg-sky-50/80 flex items-center justify-center mx-auto mb-2 shadow-xs">
                <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-8 w-auto mix-blend-multiply" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">Welcome Back</h1>
              <p className="text-xs sm:text-sm text-slate-500">Sign in to your Gulzar Books reader account.</p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-[#D91B5C] text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reader@example.com"
                    required
                    className="clay-input w-full pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-zinc-600">Password</label>
                  <Link href="/forgot-password" className="text-xs font-medium text-[#0A66A6] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="clay-input w-full pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-700"
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign In"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-xs text-zinc-500 pt-2 border-t border-zinc-100">
              New to Gulzar Books?{" "}
              <Link href="/register" className="text-[#0A66A6] font-semibold hover:underline">
                Create a free reader account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  Library,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const hasSym = /[^A-Za-z0-9]/.test(password);
  const score = [hasLen, hasUpper, hasNum, hasSym].filter(Boolean).length;

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    if (data.session) {
      await fetch("/api/cart/merge", { method: "POST" }).catch(() => {});
      router.push("/account");
      router.refresh();
      return;
    }
    setMessage("Account created! Please check your email to verify your address, then sign in.");
    setLoading(false);
  }

  return (
    <div className="bg-gradient-to-b from-sky-50/70 via-white to-white md:bg-white min-h-[calc(100vh-140px)] flex items-start md:items-center py-4 sm:py-10 pb-24 md:pb-10">
      <div className="w-full max-w-[1400px] mx-auto px-3.5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Brand Showcase */}
        <div className="hidden lg:block lg:col-span-6">
          <div className="clay-surface p-10 relative overflow-hidden space-y-8">
            <div className="pointer-events-none absolute -top-20 -left-20 w-64 h-64 rounded-full bg-[#65A30D]/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-[#F15A24]/10 blur-3xl" />

            <img src="/gulzar-logo.png" alt="Gulzar Books" className="relative h-24 w-auto mix-blend-multiply" />

            <div className="relative space-y-3">
              <h2 className="font-serif text-3xl font-semibold text-[#141414] leading-snug">
                Join the Gulzar Books reading &amp; lending community.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-md">
                Create your free reader account to save wishlists, download eBooks, track deliveries, and apply for 1–2 week home book borrowing.
              </p>
            </div>

            <div className="relative space-y-3">
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-[#0095D9] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">Personal Digital Shelf</div>
                  <div className="text-xs text-zinc-500">All your PDF and EPUB books in one place.</div>
                </div>
              </div>
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-lime-50 text-[#65A30D] flex items-center justify-center shrink-0">
                  <Library className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">Student Lending Access</div>
                  <div className="text-xs text-zinc-500">Complete KYC in your profile to borrow physical books.</div>
                </div>
              </div>
              <div className="clay-card p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141414]">Verified Invoices &amp; Support</div>
                  <div className="text-xs text-zinc-500">Track every order, payment, and support ticket.</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Claymorphism Sign Up Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 sm:p-10 shadow-[0_14px_40px_rgba(15,23,42,0.07)] border border-slate-100/90 space-y-5 sm:space-y-6">
            {/* Mode Switcher */}
            <div className="rounded-full bg-slate-100 p-1 grid grid-cols-2 gap-1">
              <Link
                href="/login"
                className="py-2.5 text-center text-xs font-bold text-slate-600 hover:text-[#0A66A6]"
              >
                Sign In
              </Link>
              <span className="clay-btn-primary py-2.5 text-center text-xs font-bold">
                Create Account
              </span>
            </div>

            <div className="text-center space-y-1">
              <div className="lg:hidden w-12 h-12 rounded-2xl bg-sky-50/80 flex items-center justify-center mx-auto mb-2 shadow-xs">
                <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-8 w-auto mix-blend-multiply" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">Create Account</h1>
              <p className="text-xs sm:text-sm text-slate-500">Start reading and borrowing with Gulzar Books.</p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-[#D91B5C] text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {message && (
              <div className="p-3.5 rounded-2xl bg-lime-50 border border-lime-200 text-[#4D7C0F] text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    required
                    className="clay-input w-full pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]"
                  />
                </div>
              </div>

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
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    required
                    minLength={8}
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

                {password.length > 0 && (
                  <div className="grid grid-cols-4 gap-1.5 h-1.5 mt-2">
                    {[1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        className={`rounded-full ${
                          idx <= score
                            ? score <= 1
                              ? "bg-[#D91B5C]"
                              : score === 2
                                ? "bg-amber-400"
                                : score === 3
                                  ? "bg-[#0095D9]"
                                  : "bg-[#65A30D]"
                            : "bg-zinc-200"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold disabled:opacity-50"
              >
                {loading ? "Creating account..." : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-xs text-zinc-500 pt-2 border-t border-zinc-100">
              Already have an account?{" "}
              <Link href="/login" className="text-[#0A66A6] font-semibold hover:underline">
                Sign in here
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

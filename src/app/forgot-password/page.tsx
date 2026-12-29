"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Mail, ArrowRight, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/account/security`,
    });
    setLoading(false);
    if (err) setError(err.message);
    else setSent(true);
  }

  return (
    <div className="bg-white min-h-[calc(100vh-140px)] flex items-center justify-center p-4">
      <div className="w-full max-w-md clay-surface p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <img src="/gulzar-logo.png" alt="Gulzar Books" className="h-20 mx-auto mix-blend-multiply" />
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Reset Password</h1>
          <p className="text-sm text-zinc-500">
            Enter your email and we will send you a secure reset link.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-[#D91B5C] text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sent ? (
          <div className="p-4 rounded-2xl bg-lime-50 border border-lime-200 text-[#4D7C0F] text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              Password reset link sent to <strong>{email}</strong>. Please check your inbox and spam folder.
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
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
            <button
              type="submit"
              disabled={loading}
              className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Reset Link"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-zinc-100">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66A6] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

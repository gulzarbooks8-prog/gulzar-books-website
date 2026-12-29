"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  LogOut,
  Lock,
  Smartphone,
} from "lucide-react";

export default function AccountSecurityPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [lastSignIn, setLastSignIn] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setEmail(user.email ?? "");
        setLastSignIn(user.last_sign_in_at ?? null);
      }
    });
  }, []);

  const hasLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const hasSym = /[^A-Za-z0-9]/.test(password);
  const score = [hasLen, hasUpper, hasNum, hasSym].filter(Boolean).length;
  const strengthLabel =
    score <= 1 ? "Weak" : score === 2 ? "Fair" : score === 3 ? "Strong" : "Very Strong";
  const strengthColor =
    score <= 1 ? "bg-[#D91B5C]" : score === 2 ? "bg-amber-400" : score === 3 ? "bg-[#0095D9]" : "bg-[#65A30D]";

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    if (password !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (currentPassword && email) {
      const { error: reauthErr } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (reauthErr) {
        setBusy(false);
        setErr("Current password is incorrect.");
        return;
      }
    }
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(error.message);
    else {
      setMsg("Password updated successfully.");
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
    }
  }

  async function signOutAll() {
    const supabase = createClient();
    await supabase.auth.signOut({ scope: "global" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Security &amp; Sessions</h1>
        <p className="text-sm text-zinc-600 mt-0.5">
          Manage your password strength, active sessions, and account protection.
        </p>
      </div>

      {/* Security Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-lime-50 text-[#65A30D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">Email Protection</div>
            <div className="text-xs sm:text-sm font-bold text-[#141414]">Verified Account</div>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-[#0A66A6] flex items-center justify-center shrink-0">
            <Lock className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">Session Scope</div>
            <div className="text-xs sm:text-sm font-bold text-[#141414]">Isolated Reader Auth</div>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
            <Smartphone className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">Signed In As</div>
            <div className="text-xs sm:text-sm font-bold text-[#141414] truncate">{email || "—"}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Change Password */}
        <form onSubmit={updatePassword} className="lg:col-span-7 clay-surface p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2 font-serif text-xl font-semibold text-[#141414] pb-3 border-b border-zinc-100">
            <KeyRound className="w-5 h-5 text-[#D91B5C]" /> Change Password
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Current Password (if changing)</label>
              <input
                type={showPass ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  className="clay-input w-full px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-700"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {password.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Password Strength</span>
                  <span className="font-semibold text-[#141414]">{strengthLabel}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 h-1.5">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className={`rounded-full ${idx <= score ? strengthColor : "bg-zinc-200"}`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-zinc-500 pt-1">
                  <span className={hasLen ? "text-[#65A30D] font-medium" : ""}>✓ 8+ characters</span>
                  <span className={hasUpper ? "text-[#65A30D] font-medium" : ""}>✓ Uppercase letter</span>
                  <span className={hasNum ? "text-[#65A30D] font-medium" : ""}>✓ Number</span>
                  <span className={hasSym ? "text-[#65A30D] font-medium" : ""}>✓ Symbol (!@#$)</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Confirm New Password</label>
              <input
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                minLength={8}
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {msg && <p className="text-xs text-[#65A30D] font-semibold">{msg}</p>}
          {err && <p className="text-xs text-[#D91B5C] font-semibold">{err}</p>}

          <button
            type="submit"
            disabled={busy}
            className="clay-btn-primary px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            {busy ? "Updating..." : "Update Password"}
          </button>
        </form>

        {/* Session Control */}
        <div className="lg:col-span-5 clay-surface p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2 font-serif text-xl font-semibold text-[#141414] pb-3 border-b border-zinc-100">
            <ShieldCheck className="w-5 h-5 text-[#0095D9]" /> Active Session
          </div>
          <div className="clay-card p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Account Email</span>
              <span className="font-semibold text-[#141414]">{email || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Last Sign In</span>
              <span className="font-semibold text-[#141414]">
                {lastSignIn ? new Date(lastSignIn).toLocaleString() : "Current session"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Cookie Scope</span>
              <code className="text-[#0A66A6] font-mono">gulzar-store-auth</code>
            </div>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Your customer session is protected by Row-Level Security and isolated from staff/admin operations. If you used a shared device, sign out from all devices below.
          </p>
          <button
            type="button"
            onClick={signOutAll}
            className="clay-pill w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#D91B5C] hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" />
            Sign Out From All Devices
          </button>
        </div>
      </div>
    </div>
  );
}

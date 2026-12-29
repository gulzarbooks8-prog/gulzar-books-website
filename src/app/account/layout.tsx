import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AccountSignOutButton } from "@/components/AccountSignOutButton";
import {
  LayoutDashboard,
  ShoppingBag,
  CreditCard,
  FileText,
  BookOpen,
  Bookmark,
  Library,
  Heart,
  Star,
  Bell,
  LifeBuoy,
  Clock,
  User,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard, color: "text-[#0095D9]" },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag, color: "text-[#0A66A6]" },
  { href: "/account/payments", label: "Payments", icon: CreditCard, color: "text-[#65A30D]" },
  { href: "/account/documents", label: "Invoices & Receipts", icon: FileText, color: "text-[#D91B5C]" },
  { href: "/account/library", label: "Digital Library", icon: BookOpen, color: "text-[#0095D9]" },
  { href: "/account/reservations", label: "Reservations", icon: Bookmark, color: "text-[#F15A24]" },
  { href: "/account/loans", label: "Library Loans", icon: Library, color: "text-[#65A30D]" },
  { href: "/account/card", label: "Library Card", icon: CreditCard, color: "text-[#0A66A6]" },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart, color: "text-[#D91B5C]" },
  { href: "/account/reviews", label: "My Reviews", icon: Star, color: "text-amber-500" },
  { href: "/account/notifications", label: "Notifications", icon: Bell, color: "text-[#F15A24]" },
  { href: "/account/support", label: "Support Tickets", icon: LifeBuoy, color: "text-[#0A66A6]" },
  { href: "/account/history", label: "Activity History", icon: Clock, color: "text-[#0095D9]" },
  { href: "/account/profile", label: "Profile", icon: User, color: "text-[#65A30D]" },
  { href: "/account/addresses", label: "Addresses", icon: MapPin, color: "text-[#F15A24]" },
  { href: "/account/security", label: "Security", icon: ShieldCheck, color: "text-[#D91B5C]" },
];

async function AccountShell({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, is_verified, avatar_asset_id, account_type")
    .eq("id", user.id)
    .single();

  if (profile?.account_type === "staff") {
    redirect("/login");
  }

  const displayName = profile?.full_name || user.email?.split("@")[0] || "Reader";
  const initials = displayName
    .split(" ")
    .map((s: string) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="bg-white min-h-screen">
      <div className="h-1 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
      <div className="w-full px-4 sm:px-8 lg:px-8 py-6">
        <aside className="mb-6 lg:mb-0 lg:fixed lg:top-4 lg:bottom-4 lg:left-6 lg:w-64 lg:z-30">
          <div className="clay-surface p-4 space-y-4 lg:h-full lg:flex lg:flex-col">
            <Link
              href="/"
              className="clay-pill w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-[#0A66A6] hover:bg-sky-50 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Gulzar Store
            </Link>
            {/* User Identity Card */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-rose-50 border border-zinc-100 flex items-center gap-3">
              {profile?.avatar_asset_id ? (
                <img
                  src={`/api/account/avatar?id=${profile.avatar_asset_id}`}
                  alt={displayName}
                  className="w-11 h-11 rounded-2xl object-cover shrink-0 shadow-sm border border-white"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] via-[#0A66A6] to-[#D91B5C] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#141414] truncate">{displayName}</div>
                <div className="text-xs text-zinc-500 truncate">{user.email}</div>
                {profile?.is_verified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#65A30D] mt-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified Member
                  </span>
                )}
              </div>
            </div>

            <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5 lg:flex-1 lg:overflow-y-auto lg:pr-1">
              {ACCOUNT_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#141414] hover:bg-sky-50/70 hover:text-[#0A66A6] transition"
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-zinc-100">
              <AccountSignOutButton />
            </div>
          </div>
        </aside>
        <div className="lg:pl-72 min-w-0">{children}</div>
      </div>
    </div>
  );
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading account...</div>}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}

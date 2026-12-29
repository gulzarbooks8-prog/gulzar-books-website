"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Heart,
  LayoutDashboard,
  Library,
  LifeBuoy,
  MapPin,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Star,
  User,
  X,
} from "lucide-react";
import { AccountSignOutButton } from "@/components/AccountSignOutButton";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", shortLabel: "Overview", icon: LayoutDashboard, color: "text-[#0095D9]", gradient: "linear-gradient(135deg, #00AEEF, #0A66A6)" },
  { href: "/account/orders", label: "Orders", shortLabel: "Orders", icon: ShoppingBag, color: "text-[#0A66A6]", gradient: "linear-gradient(135deg, #0095D9, #0A66A6)" },
  { href: "/account/payments", label: "Payments", shortLabel: "Payments", icon: CreditCard, color: "text-[#65A30D]", gradient: "linear-gradient(135deg, #84CC16, #4D7C0F)" },
  { href: "/account/documents", label: "Invoices & Receipts", shortLabel: "Invoices", icon: FileText, color: "text-[#D91B5C]", gradient: "linear-gradient(135deg, #F43F5E, #D91B5C)" },
  { href: "/account/library", label: "Digital Library", shortLabel: "eBooks", icon: BookOpen, color: "text-[#0095D9]", gradient: "linear-gradient(135deg, #38BDF8, #0284C7)" },
  { href: "/account/reservations", label: "Reservations", shortLabel: "Reserve", icon: Bookmark, color: "text-[#F15A24]", gradient: "linear-gradient(135deg, #FB923C, #F15A24)" },
  { href: "/account/loans", label: "Library Loans", shortLabel: "Loans", icon: Library, color: "text-[#65A30D]", gradient: "linear-gradient(135deg, #84CC16, #65A30D)" },
  { href: "/account/card", label: "Library Card", shortLabel: "Card", icon: CreditCard, color: "text-[#0A66A6]", gradient: "linear-gradient(135deg, #0EA5E9, #1D4ED8)" },
  { href: "/account/wishlist", label: "Wishlist", shortLabel: "Wishlist", icon: Heart, color: "text-[#D91B5C]", gradient: "linear-gradient(135deg, #EC4899, #D91B5C)" },
  { href: "/account/reviews", label: "My Reviews", shortLabel: "Reviews", icon: Star, color: "text-amber-500", gradient: "linear-gradient(135deg, #FBB03B, #D97706)" },
  { href: "/account/notifications", label: "Notifications", shortLabel: "Alerts", icon: Bell, color: "text-[#F15A24]", gradient: "linear-gradient(135deg, #F97316, #EA580C)" },
  { href: "/account/support", label: "Support Tickets", shortLabel: "Support", icon: LifeBuoy, color: "text-[#0A66A6]", gradient: "linear-gradient(135deg, #0095D9, #0A66A6)" },
  { href: "/account/history", label: "Activity History", shortLabel: "History", icon: Clock, color: "text-[#0095D9]", gradient: "linear-gradient(135deg, #06B6D4, #0A66A6)" },
  { href: "/account/profile", label: "Profile", shortLabel: "Profile", icon: User, color: "text-[#65A30D]", gradient: "linear-gradient(135deg, #65A30D, #4D7C0F)" },
  { href: "/account/addresses", label: "Addresses", shortLabel: "Address", icon: MapPin, color: "text-[#F15A24]", gradient: "linear-gradient(135deg, #F59E0B, #F15A24)" },
  { href: "/account/security", label: "Security", shortLabel: "Security", icon: ShieldCheck, color: "text-[#D91B5C]", gradient: "linear-gradient(135deg, #E11D48, #9F1239)" },
];

export function AccountShellClient({
  displayName,
  email,
  initials,
  isVerified,
  avatarAssetId,
  children,
}: {
  displayName: string;
  email: string;
  initials: string;
  isVerified: boolean;
  avatarAssetId: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarContent = (
    <div className="clay-surface p-4 space-y-4 h-full flex flex-col bg-white">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className="clay-pill flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-[#0A66A6] hover:bg-sky-50 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Gulzar Store
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
          className="lg:hidden clay-pill p-2 text-zinc-600"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* User Identity Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-rose-50 border border-zinc-100 flex items-center gap-3">
        {avatarAssetId ? (
          <img
            src={`/api/account/avatar?id=${avatarAssetId}`}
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
          <div className="text-xs text-zinc-500 truncate">{email}</div>
          {isVerified && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#65A30D] mt-0.5">
              <CheckCircle2 className="w-3 h-3" />
              Verified Member
            </span>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto space-y-1 pr-1">
        {ACCOUNT_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/account"
              ? pathname === "/account"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? "bg-sky-50/90 text-[#0A66A6] font-semibold shadow-2xs"
                  : "text-[#141414] hover:bg-sky-50/60 hover:text-[#0A66A6]"
              }`}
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
  );

  return (
    <div className="bg-[#F4F7FB] lg:bg-white min-h-screen overflow-x-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />

      {/* Mobile Top App Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200/80 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {avatarAssetId ? (
            <img
              src={`/api/account/avatar?id=${avatarAssetId}`}
              alt={displayName}
              className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-xs border border-white"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0095D9] via-[#0A66A6] to-[#D91B5C] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-serif font-semibold text-sm text-[#141414] truncate">
              {displayName}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">{email}</div>
          </div>
        </div>

        <Link
          href="/"
          className="clay-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A66A6] shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Store
        </Link>
      </div>

      {/* Mobile Native App Bottom Sheet Launcher */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full rounded-t-[28px] bg-white shadow-[0_-18px_48px_rgba(15,23,42,0.22)] max-h-[86vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            {/* Header Bar */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {avatarAssetId ? (
                  <img
                    src={`/api/account/avatar?id=${avatarAssetId}`}
                    alt={displayName}
                    className="w-10 h-10 rounded-2xl object-cover shrink-0 shadow-xs"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0095D9] via-[#0A66A6] to-[#D91B5C] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#141414] truncate">{displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{email}</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-[#0A66A6]"
                >
                  Store
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 3-Column Claymorphism App Launcher Grid */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-3 gap-3 bg-[#F4F7FB]/60">
              {ACCOUNT_LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/account"
                    ? pathname === "/account"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-2xl py-3 px-2 text-center border-0 outline-none transition active:scale-95 ${
                      active
                        ? "bg-sky-50 shadow-[6px_8px_18px_rgba(10,102,166,0.16),-4px_-4px_12px_rgba(255,255,255,0.95),inset_2px_2px_4px_rgba(255,255,255,0.95)]"
                        : "bg-white shadow-[6px_8px_16px_rgba(15,23,42,0.06),-4px_-4px_10px_rgba(255,255,255,0.95),inset_2px_2px_4px_rgba(255,255,255,0.95)]"
                    }`}
                  >
                    <span
                      style={{
                        width: 48,
                        height: 48,
                        minWidth: 48,
                        minHeight: 48,
                        background: item.gradient,
                        boxShadow:
                          "0 8px 16px rgba(15,23,42,0.16), inset 2px 2px 4px rgba(255,255,255,0.45), inset -2px -3px 6px rgba(0,0,0,0.18)",
                      }}
                      className="shrink-0 rounded-[16px] text-white flex items-center justify-center"
                    >
                      <Icon className="w-5 h-5" strokeWidth={2.2} />
                    </span>
                    <span
                      className={`text-[11px] font-bold leading-tight truncate w-full ${
                        active ? "text-[#0A66A6]" : "text-[#141414]"
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Bottom Sign Out */}
            <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <AccountSignOutButton />
            </div>
          </div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:fixed lg:top-4 lg:bottom-4 lg:left-6 lg:w-64 lg:z-30">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:py-6 lg:pb-6 lg:pl-76 min-w-0">
        {children}
      </div>

      {/* Mobile Native-App Bottom Navigation Bar */}
      <nav
        aria-label="Student Dashboard Navigation"
        className="lg:hidden fixed bottom-2 inset-x-2 z-40 rounded-2xl bg-white/95 backdrop-blur-lg border border-zinc-200/80 shadow-[0_-6px_28px_rgba(10,102,166,0.14)] grid grid-cols-5 h-16 px-1"
      >
        {[
          { href: "/account", label: "Overview", Icon: LayoutDashboard, exact: true },
          { href: "/account/orders", label: "Orders", Icon: ShoppingBag },
          { href: "/account/card", label: "Card", Icon: CreditCard },
          { href: "/account/loans", label: "Loans", Icon: Library },
        ].map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active ? "text-[#0A66A6]" : "text-zinc-500"
              }`}
            >
              <div className={`p-1.5 rounded-xl transition ${active ? "bg-sky-100/80 text-[#0A66A6]" : ""}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            drawerOpen ? "text-[#0A66A6]" : "text-zinc-500"
          }`}
        >
          <div className={`p-1.5 rounded-xl ${drawerOpen ? "bg-sky-100/80 text-[#0A66A6]" : ""}`}>
            <Menu className="w-5 h-5" />
          </div>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}

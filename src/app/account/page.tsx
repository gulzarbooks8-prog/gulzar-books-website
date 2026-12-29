import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal, formatMoney } from "@/lib/format";
import {
  ShoppingBag,
  Bookmark,
  Library,
  BookOpen,
  Bell,
  ArrowRight,
  Sparkles,
  LifeBuoy,
  Clock,
} from "lucide-react";

export default async function AccountOverviewPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [
    { data: profile },
    { count: openOrders },
    { count: activeLoans },
    { count: readyPickups },
    { count: ebooks },
    { count: unreadNotifs },
    { data: recentOrders },
    { data: recentEvents },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user!.id).single(),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("user_id", user!.id).in("status", ["pending", "confirmed"]),
    supabase.from("loans").select("*", { count: "exact", head: true }).eq("user_id", user!.id).in("status", ["checked_out", "overdue"]),
    supabase.from("reservations").select("*", { count: "exact", head: true }).eq("user_id", user!.id).eq("status", "ready_for_pickup"),
    supabase.from("digital_entitlements").select("*", { count: "exact", head: true }).eq("user_id", user!.id).eq("status", "active"),
    supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", user!.id).is("read_at", null),
    supabase.from("orders").select("id, reference, status, total_minor, currency, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(3),
    supabase.from("business_events").select("*").eq("user_id", user!.id).eq("visibility", "customer").order("created_at", { ascending: false }).limit(5),
  ]);

  const cards = [
    {
      label: "Open Orders",
      value: openOrders ?? 0,
      href: "/account/orders",
      icon: ShoppingBag,
      gradient: "linear-gradient(135deg, #00AEEF, #0A66A6)",
      numColor: "text-[#0A66A6]",
    },
    {
      label: "Ready Pickups",
      value: readyPickups ?? 0,
      href: "/account/reservations",
      icon: Bookmark,
      gradient: "linear-gradient(135deg, #FB923C, #F15A24)",
      numColor: "text-[#F15A24]",
    },
    {
      label: "Active Loans",
      value: activeLoans ?? 0,
      href: "/account/loans",
      icon: Library,
      gradient: "linear-gradient(135deg, #84CC16, #4D7C0F)",
      numColor: "text-[#4D7C0F]",
    },
    {
      label: "Digital eBooks",
      value: ebooks ?? 0,
      href: "/account/library",
      icon: BookOpen,
      gradient: "linear-gradient(135deg, #F43F5E, #D91B5C)",
      numColor: "text-[#D91B5C]",
    },
    {
      label: "Unread Alerts",
      value: unreadNotifs ?? 0,
      href: "/account/notifications",
      icon: Bell,
      gradient: "linear-gradient(135deg, #FBB03B, #D97706)",
      numColor: "text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Premium Reader Hero Banner */}
      <section
        style={{ background: "linear-gradient(135deg, #0A66A6 0%, #0E7490 55%, #0095D9 100%)" }}
        className="rounded-3xl p-5 sm:p-8 text-white relative overflow-hidden shadow-[0_14px_34px_rgba(10,102,166,0.24)]"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-14 left-1/4 w-48 h-48 rounded-full bg-[#D91B5C]/25 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#FBB03B]" />
              Reader Dashboard
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-2 leading-tight">
              Welcome back, {profile?.full_name || "Reader"}
            </h1>
            <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-xl">
              Track orders, open licensed eBooks, manage your library card &amp; loans.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/books"
              className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0A66A6] shadow-sm active:scale-95 transition"
            >
              Browse Books
            </Link>
            <Link
              href="/account/support"
              className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white border border-white/25 inline-flex items-center gap-1.5 active:scale-95 transition"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              Get Help
            </Link>
          </div>
        </div>
      </section>

      {/* 5 Colorful App KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-2xl bg-white p-3.5 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3 active:scale-[0.98] transition"
            >
              <div
                style={{ background: c.gradient }}
                className="w-10 h-10 rounded-[13px] text-white flex items-center justify-center shrink-0 shadow-sm"
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-xl sm:text-2xl font-extrabold leading-none ${c.numColor}`}>
                  {c.value}
                </div>
                <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate">
                  {c.label}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Orders & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="clay-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#141414]">Recent Orders</h2>
            <Link href="/account/orders" className="text-xs font-semibold text-[#0A66A6] hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {(recentOrders ?? []).length === 0 ? (
            <div className="py-6 text-center text-sm text-zinc-500">
              No orders yet.{" "}
              <Link href="/books" className="text-[#0A66A6] font-medium hover:underline">
                Explore the catalog
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {(recentOrders ?? []).map((o) => (
                <Link
                  key={o.id}
                  href={`/account/orders/${o.id}`}
                  className="clay-card p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-sm text-[#0A66A6]">{o.reference}</div>
                    <div className="text-xs text-zinc-500">{formatDateLocal(o.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">{formatMoney(o.total_minor, o.currency)}</div>
                    <span className="text-[11px] capitalize px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6]">
                      {o.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="clay-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#141414]">Recent Activity</h2>
            <Link href="/account/history" className="text-xs font-semibold text-[#D91B5C] hover:underline inline-flex items-center gap-1">
              Full timeline <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {(recentEvents ?? []).length === 0 ? (
            <div className="py-6 text-center text-sm text-zinc-500">
              Your purchases, loans, and downloads will appear here.
            </div>
          ) : (
            <ul className="space-y-3">
              {(recentEvents ?? []).map((ev) => (
                <li key={ev.id} className="flex items-start gap-3 text-sm">
                  <div className="w-7 h-7 rounded-xl bg-sky-50 text-[#0095D9] flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[#141414]">{ev.title}</div>
                    <div className="text-xs text-zinc-500">{formatDateLocal(ev.created_at)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

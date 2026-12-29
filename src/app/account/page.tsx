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
      tone: "bg-sky-50 text-[#0A66A6] border-sky-100",
      numColor: "text-[#0A66A6]",
    },
    {
      label: "Ready Pickups",
      value: readyPickups ?? 0,
      href: "/account/reservations",
      icon: Bookmark,
      tone: "bg-orange-50 text-[#F15A24] border-orange-100",
      numColor: "text-[#F15A24]",
    },
    {
      label: "Active Loans",
      value: activeLoans ?? 0,
      href: "/account/loans",
      icon: Library,
      tone: "bg-lime-50 text-[#65A30D] border-lime-100",
      numColor: "text-[#65A30D]",
    },
    {
      label: "Digital eBooks",
      value: ebooks ?? 0,
      href: "/account/library",
      icon: BookOpen,
      tone: "bg-rose-50 text-[#D91B5C] border-rose-100",
      numColor: "text-[#D91B5C]",
    },
    {
      label: "Unread Alerts",
      value: unreadNotifs ?? 0,
      href: "/account/notifications",
      icon: Bell,
      tone: "bg-amber-50 text-amber-600 border-amber-100",
      numColor: "text-amber-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="clay-surface p-6 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#0095D9]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 w-56 h-56 rounded-full bg-[#D91B5C]/10 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#D91B5C]" />
              Reader Dashboard
            </span>
            <h1 className="font-serif text-3xl font-semibold text-[#141414] mt-2">
              Welcome back, {profile?.full_name || "Reader"}
            </h1>
            <p className="text-sm text-zinc-600 mt-1">
              Track your orders, download licensed eBooks, manage library loans, and view your full activity.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/books" className="clay-btn-primary px-5 py-2.5 text-xs font-semibold">
              Browse Books
            </Link>
            <Link href="/account/support" className="clay-pill px-4 py-2.5 text-xs font-semibold text-[#141414] inline-flex items-center gap-1.5">
              <LifeBuoy className="w-3.5 h-3.5 text-[#0A66A6]" />
              Get Help
            </Link>
          </div>
        </div>
      </section>

      {/* 5 Colorful Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href} className="clay-card p-4 space-y-3 block">
              <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${c.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className={`text-2xl font-bold ${c.numColor}`}>{c.value}</div>
                <div className="text-xs font-medium text-zinc-600 mt-0.5">{c.label}</div>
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

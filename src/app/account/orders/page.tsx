import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import { ShoppingBag, Search, ArrowRight } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-sky-50 text-[#0A66A6] border-sky-200",
  completed: "bg-lime-50 text-[#4D7C0F] border-lime-200",
  cancelled: "bg-rose-50 text-[#D91B5C] border-rose-200",
  review_required: "bg-orange-50 text-[#F15A24] border-orange-200",
};

export default async function AccountOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let query = supabase
    .from("orders")
    .select("id, reference, status, payment_status, fulfillment_method, total_minor, currency, created_at, order_items(id)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  if (sp.q) query = query.ilike("reference", `%${sp.q}%`);
  if (sp.status) query = query.eq("status", sp.status);
  const { data: orders } = await query;

  const statuses = ["", "pending", "confirmed", "completed", "cancelled"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">My Orders</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Track fulfillment &amp; invoices.</p>
        </div>
        <Link href="/books" className="clay-btn-primary px-4 py-2 text-xs font-bold shrink-0">
          Shop Books
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-2.5">
        <form className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Order reference (ORD-...)"
              className="clay-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <button type="submit" className="clay-btn-primary px-4 py-2 text-xs font-bold shrink-0">
            Search
          </button>
        </form>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {statuses.map((st) => (
            <Link
              key={st || "all"}
              href={st ? `/account/orders?status=${st}` : "/account/orders"}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                (sp.status ?? "") === st
                  ? "bg-[#0A66A6] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {st || "All Orders"}
            </Link>
          ))}
        </div>
      </div>

      {(orders ?? []).length === 0 ? (
        <div className="rounded-3xl bg-white p-8 sm:p-12 text-center shadow-[0_8px_24px_rgba(15,23,42,0.05)] border border-slate-100 space-y-3">
          <div
            style={{ background: "linear-gradient(135deg, #00AEEF, #0A66A6)" }}
            className="w-13 h-13 rounded-[16px] text-white flex items-center justify-center mx-auto shadow-md"
          >
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-lg sm:text-xl font-bold text-[#141414]">No matching orders</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
            When you purchase print or digital books, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(orders ?? []).map((o) => {
            const count = ((o.order_items as unknown as Array<{ id: string }>) ?? []).length;
            return (
              <Link
                key={o.id}
                href={`/account/orders/${o.id}`}
                className="clay-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 block"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-[#0A66A6]">{o.reference}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${STATUS_BADGE[o.status] ?? "bg-zinc-50 text-zinc-700"}`}>
                      {o.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500">
                    {formatDateLocal(o.created_at)} · {count} item{count === 1 ? "" : "s"} ·{" "}
                    <span className="capitalize">{o.fulfillment_method.replace("_", " ")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-base font-bold text-[#141414]">{formatMoney(o.total_minor, o.currency)}</div>
                    <div className="text-[11px] capitalize text-zinc-500">
                      Payment: {o.payment_status.replace("_", " ")}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-400" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

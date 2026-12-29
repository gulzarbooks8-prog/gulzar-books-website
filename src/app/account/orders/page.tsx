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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">My Orders</h1>
          <p className="text-sm text-zinc-600 mt-0.5">Track fulfillment, download invoices, and review past purchases.</p>
        </div>
        <Link href="/books" className="clay-btn-primary px-5 py-2.5 text-xs font-semibold self-start">
          Shop More Books
        </Link>
      </div>

      {/* Filters */}
      <div className="clay-surface p-4 space-y-3">
        <form className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
            <input
              type="text"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Search by order reference (e.g. ORD-...)..."
              className="clay-input w-full pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="clay-btn-primary px-5 py-2.5 text-sm font-medium">
            Search
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {statuses.map((st) => (
            <Link
              key={st || "all"}
              href={st ? `/account/orders?status=${st}` : "/account/orders"}
              className={`clay-pill px-3.5 py-1.5 text-xs font-semibold capitalize ${
                (sp.status ?? "") === st ? "bg-sky-50 text-[#0A66A6] border-sky-200" : "text-zinc-600"
              }`}
            >
              {st || "All Orders"}
            </Link>
          ))}
        </div>
      </div>

      {(orders ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 text-[#0095D9] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">No matching orders</h2>
          <p className="text-sm text-zinc-500">When you purchase print or digital books, they will appear here.</p>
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

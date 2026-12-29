import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";
import { Clock, ShoppingBag, Library, Bookmark } from "lucide-react";

export default async function AccountHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; q?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let query = supabase
    .from("business_events")
    .select("*")
    .eq("user_id", user!.id)
    .eq("visibility", "customer")
    .order("created_at", { ascending: false });

  if (sp.type) query = query.eq("entity_type", sp.type);
  if (sp.q) query = query.ilike("reference", `%${sp.q}%`);

  const { data: events } = await query.limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Activity History</h1>
        <p className="text-sm text-zinc-600 mt-0.5">Complete timeline of your orders, payments, reservations, and loans.</p>
      </div>

      <form className="clay-surface p-4 flex flex-wrap gap-3">
        <input
          type="text"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search reference..."
          className="clay-input flex-1 min-w-[180px] px-3.5 py-2 text-sm"
        />
        <select
          name="type"
          defaultValue={sp.type ?? ""}
          className="clay-input px-3 py-2 text-sm"
        >
          <option value="">All Activity</option>
          <option value="order">Orders &amp; Payments</option>
          <option value="reservation">Reservations</option>
          <option value="loan">Library Loans</option>
        </select>
        <button type="submit" className="clay-btn-primary px-5 py-2 text-sm font-medium">
          Filter
        </button>
      </form>

      {(events ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-2">
          <Clock className="w-10 h-10 text-[#0095D9] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">No activity recorded yet</h2>
        </div>
      ) : (
        <div className="clay-surface p-6 space-y-4">
          {(events ?? []).map((ev) => {
            const Icon =
              ev.entity_type === "order"
                ? ShoppingBag
                : ev.entity_type === "loan"
                  ? Library
                  : Bookmark;
            const tone =
              ev.entity_type === "order"
                ? "bg-sky-50 text-[#0A66A6]"
                : ev.entity_type === "loan"
                  ? "bg-lime-50 text-[#65A30D]"
                  : "bg-orange-50 text-[#F15A24]";

            return (
              <div key={ev.id} className="clay-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-[#141414]">{ev.title}</div>
                    <div className="text-xs text-zinc-500">
                      {ev.reference ? `Ref: ${ev.reference} · ` : ""}
                      {formatDateLocal(ev.created_at)}
                    </div>
                  </div>
                </div>
                {ev.entity_type === "order" && (
                  <Link href={`/account/orders/${ev.entity_id}`} className="text-xs font-semibold text-[#0A66A6] hover:underline">
                    Open Order →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

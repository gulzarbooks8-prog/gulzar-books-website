import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal, formatEditionLabel } from "@/lib/format";

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: order } = await supabase
    .from("orders")
    .select("*, order_items (*), shipments (*), pickups (*), invoices (*), receipts (*)")
    .eq("id", id)
    .eq("user_id", user!.id)
    .single();

  if (!order) notFound();

  const { data: events } = await supabase
    .from("business_events")
    .select("*")
    .eq("entity_type", "order")
    .eq("entity_id", order.id)
    .eq("visibility", "customer")
    .order("created_at", { ascending: false });

  const invoices = (order.invoices as unknown as Array<{ id: string; document_number: string }>) ?? [];
  const receipts = (order.receipts as unknown as Array<{ id: string; document_number: string; document_type: string }>) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/account/orders" className="text-xs text-[#0A66A6] hover:underline">
            ← Back to orders
          </Link>
          <h1 className="font-serif text-3xl font-semibold mt-1">Order {order.reference}</h1>
          <p className="text-xs text-zinc-500 mt-0.5">Placed on {formatDateLocal(order.created_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoices.map((inv) => (
            <a
              key={inv.id}
              href={`/api/documents/${inv.id}/download?type=invoice`}
              className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-medium hover:bg-zinc-50"
            >
              Download Invoice ({inv.document_number})
            </a>
          ))}
          {receipts.map((rcp) => (
            <a
              key={rcp.id}
              href={`/api/documents/${rcp.id}/download?type=receipt`}
              className="px-3.5 py-2 rounded-lg clay-btn-primary text-xs font-medium"
            >
              {rcp.document_type === "refund_confirmation" ? "Refund Doc" : "Receipt"} ({rcp.document_number})
            </a>
          ))}
        </div>
      </div>

      <div className="clay-surface p-6 space-y-4">
        <div className="flex flex-wrap gap-6 text-sm border-b border-zinc-100 pb-4">
          <div>
            <span className="text-zinc-500">Order Status:</span>{" "}
            <span className="font-semibold capitalize">{order.status.replace("_", " ")}</span>
          </div>
          <div>
            <span className="text-zinc-500">Payment:</span>{" "}
            <span className="font-semibold capitalize">{order.payment_status.replace("_", " ")}</span>
          </div>
          <div>
            <span className="text-zinc-500">Fulfillment:</span>{" "}
            <span className="font-semibold capitalize">{order.fulfillment_method.replace("_", " ")}</span>
          </div>
        </div>

        <div className="divide-y divide-zinc-100">
          {(order.order_items as unknown as Array<{
            id: string;
            title_snapshot: string;
            format_snapshot: string;
            quantity: number;
            line_total_minor: number;
          }>).map((item) => (
            <div key={item.id} className="py-3 flex justify-between text-sm">
              <div>
                <div className="font-medium">{item.title_snapshot}</div>
                <div className="text-xs text-zinc-500">
                  {formatEditionLabel(item.format_snapshot)} × {item.quantity}
                </div>
              </div>
              <div className="font-semibold">{formatMoney(item.line_total_minor, order.currency)}</div>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-100 pt-4 space-y-1 text-sm text-right">
          <div className="text-zinc-600">Subtotal: {formatMoney(order.subtotal_minor, order.currency)}</div>
          {order.discount_minor > 0 && (
            <div className="text-[#65A30D]">Discount: −{formatMoney(order.discount_minor, order.currency)}</div>
          )}
          <div className="text-zinc-600">Shipping: {formatMoney(order.shipping_minor, order.currency)}</div>
          <div className="text-lg font-semibold text-[#0A66A6]">
            Total: {formatMoney(order.total_minor, order.currency)}
          </div>
        </div>
      </div>

      <div className="clay-surface p-6 space-y-3">
        <h2 className="font-serif text-xl font-semibold">Order Timeline</h2>
        {(events ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500">No events recorded yet.</p>
        ) : (
          <ul className="space-y-3">
            {(events ?? []).map((ev) => (
              <li key={ev.id} className="flex items-start justify-between text-sm border-l-2 border-[#0A66A6] pl-3">
                <div>
                  <div className="font-medium text-zinc-900">{ev.title}</div>
                  {ev.reason && <div className="text-xs text-zinc-600">{ev.reason}</div>}
                </div>
                <span className="text-xs text-zinc-500">{formatDateLocal(ev.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

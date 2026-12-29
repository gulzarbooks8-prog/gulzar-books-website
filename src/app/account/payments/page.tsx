import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import { CreditCard, CheckCircle2, RotateCcw } from "lucide-react";

export default async function AccountPaymentsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: orders } = await supabase
    .from("orders")
    .select("id, reference, payment_attempts (*), refunds (*)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  const attempts = (orders ?? []).flatMap((o) =>
    ((o.payment_attempts as unknown as Array<{
      id: string;
      method: string;
      amount_minor: number;
      currency: string;
      status: string;
      masked_reference: string | null;
      created_at: string;
    }>) ?? []).map((a) => ({ ...a, orderRef: o.reference, orderId: o.id }))
  );

  const refunds = (orders ?? []).flatMap((o) =>
    ((o.refunds as unknown as Array<{
      id: string;
      reference: string;
      amount_minor: number;
      currency: string;
      reason: string;
      status: string;
      created_at: string;
    }>) ?? []).map((r) => ({ ...r, orderRef: o.reference }))
  );

  const totalCollected = attempts
    .filter((a) => ["collected", "partially_refunded", "refunded"].includes(a.status))
    .reduce((s, a) => s + a.amount_minor, 0);
  const totalRefunded = refunds
    .filter((r) => r.status === "settled")
    .reduce((s, r) => s + r.amount_minor, 0);
  const currency = attempts[0]?.currency ?? "PKR";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Payment History</h1>
        <p className="text-sm text-zinc-600 mt-0.5">Review payment attempts, collection status, and settled refunds.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="clay-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#65A30D]">
            <CheckCircle2 className="w-4 h-4" /> Total Collected
          </div>
          <div className="text-2xl font-bold text-[#141414] mt-1">{formatMoney(totalCollected, currency)}</div>
        </div>
        <div className="clay-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D91B5C]">
            <RotateCcw className="w-4 h-4" /> Total Refunded
          </div>
          <div className="text-2xl font-bold text-[#D91B5C] mt-1">{formatMoney(totalRefunded, currency)}</div>
        </div>
        <div className="clay-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0A66A6]">
            <CreditCard className="w-4 h-4" /> Transactions
          </div>
          <div className="text-2xl font-bold text-[#0A66A6] mt-1">{attempts.length}</div>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="clay-surface p-10 text-center text-sm text-zinc-500">
          No payments recorded yet.
        </div>
      ) : (
        <div className="clay-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-sky-50/60 text-xs uppercase text-zinc-600">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3 font-semibold text-[#0A66A6]">{a.orderRef}</td>
                    <td className="px-5 py-3 capitalize">{a.method.replace(/_/g, " ")}</td>
                    <td className="px-5 py-3 font-semibold">{formatMoney(a.amount_minor, a.currency)}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-sky-50 text-[#0A66A6]">
                        {a.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-zinc-500">{formatDateLocal(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

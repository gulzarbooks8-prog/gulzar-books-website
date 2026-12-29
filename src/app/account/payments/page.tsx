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
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">Payment History</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Review payment attempts, collection status, and settled refunds.</p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white p-3 sm:p-5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#4D7C0F]">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">Collected</span>
          </div>
          <div className="text-base sm:text-2xl font-extrabold text-[#141414] mt-1 truncate">
            {formatMoney(totalCollected, currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#D91B5C]">
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">Refunded</span>
          </div>
          <div className="text-base sm:text-2xl font-extrabold text-[#D91B5C] mt-1 truncate">
            {formatMoney(totalRefunded, currency)}
          </div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#0A66A6]">
            <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">Txns</span>
          </div>
          <div className="text-base sm:text-2xl font-extrabold text-[#0A66A6] mt-1">{attempts.length}</div>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 sm:p-12 text-center shadow-[0_8px_24px_rgba(15,23,42,0.05)] border border-slate-100 space-y-2.5">
          <div
            style={{ background: "linear-gradient(135deg, #84CC16, #4D7C0F)" }}
            className="w-12 h-12 rounded-[16px] text-white flex items-center justify-center mx-auto shadow-md"
          >
            <CreditCard className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-lg font-bold text-[#141414]">No payments recorded yet</h2>
          <p className="text-xs sm:text-sm text-slate-500">Your payment attempts and receipts will appear here.</p>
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

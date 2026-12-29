import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import { FileDown, FileText } from "lucide-react";

export default async function AccountDocumentsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: invoices }, { data: receipts }] = await Promise.all([
    supabase.from("invoices").select("*").eq("owner_id", user!.id).order("created_at", { ascending: false }),
    supabase.from("receipts").select("*").eq("owner_id", user!.id).order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Invoices &amp; Receipts</h1>
        <p className="text-sm text-zinc-600 mt-0.5">Official PDF invoices, payment receipts, and refund confirmations stored securely in private R2.</p>
      </div>

      {(invoices ?? []).length === 0 && (receipts ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-2">
          <FileText className="w-10 h-10 text-[#D91B5C] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">No documents issued yet</h2>
          <p className="text-sm text-zinc-500">Invoices and receipts are automatically generated when your orders are confirmed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(invoices ?? []).map((inv) => (
            <div key={inv.id} className="clay-card p-5 flex items-center justify-between gap-4 border border-sky-100">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-[#0A66A6]">
                  Invoice
                </span>
                <div className="font-semibold text-[#141414] mt-1">{inv.document_number}</div>
                <div className="text-xs text-zinc-500">
                  {formatMoney(inv.amount_minor, inv.currency)} · {formatDateLocal(inv.created_at)}
                </div>
              </div>
              <a
                href={`/api/documents/${inv.id}/download?type=invoice`}
                className="clay-pill inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A66A6]"
              >
                <FileDown className="w-4 h-4" />
                PDF
              </a>
            </div>
          ))}
          {(receipts ?? []).map((rcp) => {
            const isRefund = rcp.document_type === "refund_confirmation";
            return (
              <div
                key={rcp.id}
                className={`clay-card p-5 flex items-center justify-between gap-4 border ${
                  isRefund ? "border-rose-100" : "border-lime-100"
                }`}
              >
                <div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      isRefund ? "bg-rose-50 text-[#D91B5C]" : "bg-lime-50 text-[#4D7C0F]"
                    }`}
                  >
                    {isRefund ? "Refund Confirmation" : "Payment Receipt"}
                  </span>
                  <div className="font-semibold text-[#141414] mt-1">{rcp.document_number}</div>
                  <div className="text-xs text-zinc-500">
                    {formatMoney(rcp.amount_minor, rcp.currency)} · {formatDateLocal(rcp.created_at)}
                  </div>
                </div>
                <a
                  href={`/api/documents/${rcp.id}/download?type=receipt`}
                  className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <FileDown className="w-4 h-4" />
                  PDF
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

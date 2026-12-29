import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";
import { RenewLoanButton } from "@/components/LoanActionsClient";
import { Library, AlertTriangle, CheckCircle2, Clock } from "lucide-react";

export default async function AccountLoansPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: loans } = await supabase
    .from("loans")
    .select("*, library_copies (barcode, editions (books (title, slug)))")
    .eq("user_id", user!.id)
    .order("checked_out_at", { ascending: false });

  const activeCount = (loans ?? []).filter((l) => l.status === "checked_out").length;
  const overdueCount = (loans ?? []).filter((l) => l.status === "overdue").length;
  const returnedCount = (loans ?? []).filter((l) => l.status === "returned").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">My Library Loans</h1>
        <p className="text-sm text-zinc-600 mt-0.5">Monitor due dates, renew eligible copies, and review returned books.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="clay-card p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0A66A6]">
            <Clock className="w-4 h-4" /> Active
          </div>
          <div className="text-2xl font-bold text-[#0A66A6] mt-1">{activeCount}</div>
        </div>
        <div className="clay-card p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D91B5C]">
            <AlertTriangle className="w-4 h-4" /> Overdue
          </div>
          <div className="text-2xl font-bold text-[#D91B5C] mt-1">{overdueCount}</div>
        </div>
        <div className="clay-card p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#65A30D]">
            <CheckCircle2 className="w-4 h-4" /> Returned
          </div>
          <div className="text-2xl font-bold text-[#65A30D] mt-1">{returnedCount}</div>
        </div>
      </div>

      {(loans ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-2">
          <Library className="w-10 h-10 text-[#65A30D] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">No library loans yet</h2>
          <p className="text-sm text-zinc-500">Checked-out physical copies will appear here with due dates and renewal options.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {(loans ?? []).map((l) => {
            const cp = l.library_copies as unknown as {
              barcode: string;
              editions?: { books?: { title: string; slug: string } | null } | null;
            } | null;
            const isOverdue = l.status === "overdue";
            return (
              <div
                key={l.id}
                className={`clay-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isOverdue ? "border-rose-200 bg-rose-50/30" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-serif font-semibold text-lg text-[#141414]">
                      {cp?.editions?.books?.title ?? "Book"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        isOverdue
                          ? "bg-rose-100 text-[#D91B5C]"
                          : l.status === "returned"
                            ? "bg-lime-50 text-[#4D7C0F]"
                            : "bg-sky-50 text-[#0A66A6]"
                      }`}
                    >
                      {l.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-600">
                    Copy: <span className="font-mono font-semibold">{cp?.barcode}</span> · Due:{" "}
                    <span className="font-semibold">{formatDateLocal(l.due_at)}</span> · Renewals:{" "}
                    {l.renewal_count}
                  </div>
                </div>
                {l.status === "checked_out" && <RenewLoanButton loanId={l.id} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

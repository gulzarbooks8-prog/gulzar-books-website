import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";
import { RenewLoanButton } from "@/components/LoanActionsClient";
import { Library, AlertTriangle, CheckCircle2, Clock, ArrowRight, CreditCard } from "lucide-react";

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
    <div className="space-y-5">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#65A30D]">
          Borrowing &amp; Due Dates
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] mt-0.5">
          My Library Loans
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Monitor due dates, renew eligible copies, and review returned books.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0A66A6]">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#00AEEF] to-[#0A66A6] text-white flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span>Active</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#0A66A6] mt-1.5">{activeCount}</div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D91B5C]">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <span>Overdue</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#D91B5C] mt-1.5">{overdueCount}</div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#4D7C0F]">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#84CC16] to-[#4D7C0F] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span>Returned</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#4D7C0F] mt-1.5">{returnedCount}</div>
        </div>
      </div>

      {(loans ?? []).length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl bg-white p-8 sm:p-12 text-center shadow-[0_10px_30px_rgba(15,23,42,0.06)] border border-slate-100 space-y-4">
          <div className="w-14 h-14 rounded-[18px] bg-gradient-to-br from-[#84CC16] to-[#4D7C0F] text-white flex items-center justify-center mx-auto shadow-[0_8px_20px_rgba(77,124,15,0.28)]">
            <Library className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-bold text-[#141414]">No library loans yet</h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              Checked-out physical copies will appear here with due dates and one-tap renewal options.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/books?format=lending_copy"
              className="clay-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold"
            >
              Browse Lending Books
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/account/card"
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-4 py-2.5 text-xs font-bold text-[#0A66A6]"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Library Card
            </Link>
          </div>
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

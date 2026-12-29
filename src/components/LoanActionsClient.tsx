"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CancelReservationButton({ reservationId }: { reservationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    await fetch(`/api/reservations/${reservationId}/cancel`, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={cancel}
      className="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50"
    >
      Cancel Reservation
    </button>
  );
}

export function RenewLoanButton({ loanId }: { loanId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function renew() {
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/loans/${loanId}/renew`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) setErr(json.error || "Cannot renew");
    else router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={renew}
        className="px-3.5 py-1.5 rounded-lg clay-btn-primary text-xs font-medium"
      >
        Renew Loan
      </button>
      {err && <span className="text-[11px] text-rose-600">{err}</span>}
    </div>
  );
}

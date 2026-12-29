import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";
import { CancelReservationButton } from "@/components/LoanActionsClient";
import { Bookmark, MapPin } from "lucide-react";

const RES_BADGE: Record<string, string> = {
  ready_for_pickup: "bg-lime-50 text-[#4D7C0F] border-lime-200",
  queued: "bg-sky-50 text-[#0A66A6] border-sky-200",
  fulfilled: "bg-zinc-100 text-zinc-700 border-zinc-200",
  cancelled: "bg-rose-50 text-[#D91B5C] border-rose-200",
  expired: "bg-amber-50 text-amber-700 border-amber-200",
};

export default async function AccountReservationsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: reservations } = await supabase
    .from("reservations")
    .select("*, editions (books (title, slug))")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Library Reservations</h1>
          <p className="text-sm text-zinc-600 mt-0.5">Track your queue position, pickup desk, and collection deadlines.</p>
        </div>
        <Link href="/books?format=lending_copy" className="clay-btn-primary px-5 py-2.5 text-xs font-semibold self-start">
          Browse Lending Copies
        </Link>
      </div>

      {(reservations ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-2">
          <Bookmark className="w-10 h-10 text-[#F15A24] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">No active reservations</h2>
          <p className="text-sm text-zinc-500">Reserve any Lending Copy edition from the catalog to borrow it in person.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {(reservations ?? []).map((r) => {
            const book = (r.editions as unknown as { books?: { title: string; slug: string } | null } | null)?.books;
            return (
              <div key={r.id} className="clay-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link href={`/books/${book?.slug ?? ""}`} className="font-serif font-semibold text-lg text-[#141414] hover:text-[#0A66A6]">
                      {book?.title ?? "Book"}
                    </Link>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${RES_BADGE[r.status] ?? "bg-zinc-50"}`}>
                      {r.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#F15A24]" /> {r.pickup_location}
                    </span>
                    {r.status === "queued" && r.queue_position != null && (
                      <span className="font-semibold text-[#0A66A6]">Queue Position #{r.queue_position}</span>
                    )}
                    {r.pickup_deadline && (
                      <span className="font-medium text-[#D91B5C]">
                        Pickup Deadline: {formatDateLocal(r.pickup_deadline)}
                      </span>
                    )}
                  </div>
                </div>
                {["queued", "ready_for_pickup"].includes(r.status) && (
                  <CancelReservationButton reservationId={r.id} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

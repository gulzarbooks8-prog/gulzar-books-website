import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";

async function OffersContent() {
  await connection();
  const supabase = await createClient();
  const { data: promos } = await supabase
    .from("promotions")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Special Offers &amp; Promotions</h1>
      {(promos ?? []).length === 0 ? (
        <p className="text-sm text-zinc-500">No active promotions right now. Check back soon!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(promos ?? []).map((p) => (
            <div key={p.id} className="clay-surface p-6 space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#D91B5C]/10 text-[#D91B5C] uppercase">
                {p.discount_type === "b2g1"
                  ? "Buy 2 Get 1 Free"
                  : p.discount_type === "percentage"
                    ? `${p.discount_value}% Off`
                    : "Special Discount"}
              </span>
              <h2 className="font-serif text-xl font-semibold">{p.name}</h2>
              {p.description && <p className="text-sm text-zinc-600">{p.description}</p>}
              {p.ends_at && (
                <p className="text-xs text-zinc-500">Ends: {formatDateLocal(p.ends_at)}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OffersPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading offers...</div>}>
      <OffersContent />
    </Suspense>
  );
}

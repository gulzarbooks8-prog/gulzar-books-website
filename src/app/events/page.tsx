import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";

async function EventsContent() {
  await connection();
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("starts_at", { ascending: true });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Upcoming Events</h1>
      {(events ?? []).length === 0 ? (
        <p className="text-sm text-zinc-500">No upcoming events scheduled yet.</p>
      ) : (
        <div className="space-y-4">
          {(events ?? []).map((ev) => (
            <div key={ev.id} className="clay-surface p-6 space-y-2">
              <div className="text-xs font-semibold text-[#65A30D]">
                {formatDateLocal(ev.starts_at, ev.timezone)} ({ev.timezone})
              </div>
              <h2 className="font-serif text-xl font-semibold">{ev.title}</h2>
              <div className="text-sm font-medium text-zinc-700">Venue: {ev.venue}</div>
              <p className="text-sm text-zinc-600">{ev.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading events...</div>}>
      <EventsContent />
    </Suspense>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateLocal } from "@/lib/format";
import { LifeBuoy, Send } from "lucide-react";

interface TicketRow {
  id: string;
  reference: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  ticket_messages: Array<{ id: string; body: string; is_staff: boolean; created_at: string }>;
}

export default function AccountSupportPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadTickets() {
    const supabase = createClient();
    const { data } = await supabase
      .from("tickets")
      .select("id, reference, subject, status, priority, created_at, ticket_messages (id, body, is_staff, created_at)")
      .order("updated_at", { ascending: false });
    setTickets((data as unknown as TicketRow[]) ?? []);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, body }),
    });
    setBusy(false);
    if (res.ok) {
      setSubject("");
      setBody("");
      loadTickets();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Support Tickets</h1>
        <p className="text-sm text-zinc-600 mt-0.5">Contact the Gulzar Books team for order, payment, or library assistance.</p>
      </div>

      <form onSubmit={createTicket} className="clay-surface p-6 space-y-4">
        <div className="flex items-center gap-2">
          <LifeBuoy className="w-5 h-5 text-[#0095D9]" />
          <h2 className="font-serif text-lg font-semibold">Open a New Ticket</h2>
        </div>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g. Question about order or ebook)"
          required
          className="clay-input w-full px-3.5 py-2.5 text-sm"
        />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Describe how we can help..."
          required
          className="clay-input w-full px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Submit Ticket
        </button>
      </form>

      <div className="space-y-4">
        {tickets.map((t) => (
          <div key={t.id} className="clay-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono font-semibold text-[#0A66A6]">{t.reference}</span>
                <h3 className="font-serif font-semibold text-lg text-[#141414]">{t.subject}</h3>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold capitalize bg-sky-50 text-[#0A66A6]">
                {t.status.replace(/_/g, " ")}
              </span>
            </div>
            <div className="space-y-2 border-t border-zinc-100 pt-3">
              {t.ticket_messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-2xl text-sm ${
                    m.is_staff ? "bg-sky-50/70 border border-sky-100" : "bg-zinc-50 border border-zinc-100"
                  }`}
                >
                  <div className="text-[11px] font-semibold text-zinc-500 mb-1">
                    {m.is_staff ? "Gulzar Support" : "You"} · {formatDateLocal(m.created_at)}
                  </div>
                  <p className="text-[#141414]">{m.body}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

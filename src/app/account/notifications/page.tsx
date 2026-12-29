"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateLocal } from "@/lib/format";
import { Bell, CheckCheck } from "lucide-react";

interface NotifRow {
  id: string;
  title: string;
  body: string;
  type: string;
  read_at: string | null;
  created_at: string;
}

export default function AccountNotificationsPage() {
  const [notifications, setNotifications] = useState<NotifRow[]>([]);
  const [prefs, setPrefs] = useState({
    order_updates: true,
    library_reminders: true,
    promotions: false,
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: notifs }, { data: prefRow }] = await Promise.all([
      supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("notification_preferences").select("*").eq("user_id", user.id).single(),
    ]);
    setNotifications((notifs as NotifRow[]) ?? []);
    if (prefRow) {
      setPrefs({
        order_updates: prefRow.order_updates,
        library_reminders: prefRow.library_reminders,
        promotions: prefRow.promotions,
      });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markAllRead() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);
    load();
  }

  async function savePrefs() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("notification_preferences").upsert({
      user_id: user.id,
      ...prefs,
      updated_at: new Date().toISOString(),
    });
    setSavedMsg("Preferences saved.");
    setTimeout(() => setSavedMsg(null), 2500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Notifications</h1>
          <p className="text-sm text-zinc-600 mt-0.5">Order updates, library due-date alerts, and communication preferences.</p>
        </div>
        {notifications.some((n) => !n.read_at) && (
          <button
            type="button"
            onClick={markAllRead}
            className="clay-pill inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A66A6]"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        )}
      </div>

      {/* Preferences */}
      <div className="clay-surface p-6 space-y-4">
        <h2 className="font-serif text-lg font-semibold">Alert Preferences</h2>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.order_updates}
              onChange={(e) => setPrefs({ ...prefs, order_updates: e.target.checked })}
            />
            Order &amp; Payment Updates
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.library_reminders}
              onChange={(e) => setPrefs({ ...prefs, library_reminders: e.target.checked })}
            />
            Library Due-Date Reminders
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.promotions}
              onChange={(e) => setPrefs({ ...prefs, promotions: e.target.checked })}
            />
            Special Offers &amp; Events
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={savePrefs} className="clay-btn-primary px-5 py-2 text-xs font-semibold">
            Save Preferences
          </button>
          {savedMsg && <span className="text-xs font-medium text-[#65A30D]">{savedMsg}</span>}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-2">
          <Bell className="w-10 h-10 text-[#F15A24] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">All caught up</h2>
          <p className="text-sm text-zinc-500">You have no notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`clay-card p-5 flex items-start justify-between gap-4 ${
                !n.read_at ? "border-sky-200 bg-sky-50/30" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.read_at && <span className="w-2 h-2 rounded-full bg-[#0095D9]" />}
                  <span className="font-semibold text-sm text-[#141414]">{n.title}</span>
                </div>
                <p className="text-sm text-zinc-600 mt-1">{n.body}</p>
                <div className="text-xs text-zinc-400 mt-1">{formatDateLocal(n.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function ContactContent() {
  await connection();
  const supabase = await createClient();
  const { data: settings } = await supabase.from("store_settings").select("*").eq("id", 1).single();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Contact &amp; Store Hours</h1>
      <div className="clay-surface p-6 space-y-3 text-sm">
        <div><span className="font-semibold">Store:</span> {settings?.store_name || "Gulzar Books"}</div>
        <div><span className="font-semibold">Email:</span> {settings?.support_email || "support@gulzarbooks.com"}</div>
        <div><span className="font-semibold">Phone:</span> {settings?.support_phone || "Available via support ticket"}</div>
        <div><span className="font-semibold">Address:</span> {settings?.store_address || "Main Store Desk"}</div>
        <div><span className="font-semibold">Hours:</span> {settings?.opening_hours || "Sat–Thu 9:00 AM – 6:00 PM"}</div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading...</div>}>
      <ContactContent />
    </Suspense>
  );
}

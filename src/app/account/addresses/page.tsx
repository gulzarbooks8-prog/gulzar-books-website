"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  MapPin,
  Plus,
  Trash2,
  Star,
  CheckCircle2,
  Phone,
  User,
  Lock,
} from "lucide-react";
import {
  LOCKED_CITY,
  LOCKED_COUNTRY_NAME,
  LOCKED_PROVINCE,
  QUETTA_LOCALITIES,
} from "@/lib/quetta-locations";
import { QuettaAddressAutocomplete } from "@/components/QuettaAddressAutocomplete";

interface Addr {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postal_code: string | null;
  country: string;
  is_default: boolean;
}

const LABEL_BADGE: Record<string, string> = {
  Home: "bg-sky-50 text-[#0A66A6] border-sky-200",
  Work: "bg-lime-50 text-[#4D7C0F] border-lime-200",
  University: "bg-rose-50 text-[#D91B5C] border-rose-200",
  Other: "bg-orange-50 text-[#F15A24] border-orange-200",
};

export default function AccountAddressesPage() {
  const [addresses, setAddresses] = useState<Addr[]>([]);
  const [label, setLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [locality, setLocality] = useState(QUETTA_LOCALITIES[0].name);
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [postalCode, setPostalCode] = useState(QUETTA_LOCALITIES[0].postalCode);
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    setAddresses((data as Addr[]) ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  function handleLocalityChange(name: string) {
    setLocality(name);
    const match = QUETTA_LOCALITIES.find((l) => l.name === name);
    if (match) setPostalCode(match.postalCode);
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const fullLine1 = line1.trim() ? `${line1.trim()}, ${locality}` : locality;
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        recipient_name: recipientName,
        phone,
        line1: fullLine1,
        line2,
        city: LOCKED_CITY,
        state: LOCKED_PROVINCE,
        postal_code: postalCode,
        country: LOCKED_COUNTRY_NAME,
        is_default: isDefault,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setRecipientName("");
      setPhone("");
      setLine1("");
      setLine2("");
      setMsg("Quetta delivery address saved.");
      load();
    }
  }

  async function setDefaultAddr(id: string) {
    await fetch("/api/account/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Saved Addresses</h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Bank-grade Quetta address directory with verified postal codes for instant delivery &amp; library cards.
          </p>
        </div>
        <span className="clay-pill px-4 py-1.5 text-xs font-semibold text-[#0A66A6]">
          {addresses.length} Saved Address{addresses.length === 1 ? "" : "es"}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Saved Address Cards */}
        <div className="xl:col-span-6 space-y-4">
          {addresses.length === 0 ? (
            <div className="clay-surface p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#F15A24] flex items-center justify-center mx-auto">
                <MapPin className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#141414]">
                No saved addresses yet
              </h2>
              <p className="text-sm text-zinc-500 max-w-md mx-auto">
                Select your Quetta locality and save your address so checkout &amp; library card delivery are one click away.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className={`clay-card p-5 flex flex-col justify-between gap-4 ${
                    a.is_default ? "border-[#0095D9] ring-1 ring-[#0095D9]/30" : ""
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          LABEL_BADGE[a.label] ?? LABEL_BADGE.Other
                        }`}
                      >
                        {a.label}
                      </span>
                      {a.is_default && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#65A30D]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Default
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 font-semibold text-sm text-[#141414]">
                      <User className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{a.recipient_name}</span>
                    </div>

                    <p className="text-xs text-zinc-600 leading-relaxed">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ""}
                      <br />
                      {a.city}, {a.state || LOCKED_PROVINCE} {a.postal_code ?? ""} · {a.country}
                    </p>

                    <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                      <Phone className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{a.phone}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                    {!a.is_default ? (
                      <button
                        type="button"
                        onClick={() => setDefaultAddr(a.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A66A6] hover:underline"
                      >
                        <Star className="w-3.5 h-3.5" /> Set as Default
                      </button>
                    ) : (
                      <span className="text-[11px] text-zinc-400">Primary delivery address</span>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(a.id)}
                      aria-label="Delete address"
                      className="clay-pill p-1.5 text-[#D91B5C] hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Add New Quetta Address Form */}
        <form onSubmit={addAddress} className="xl:col-span-6 clay-surface p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-100">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F15A24] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#141414]">
                Add Quetta Address
              </h2>
              <p className="text-xs text-zinc-500">
                Country locked to Pakistan · City set to Quetta
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">Address Label</label>
            <div className="flex flex-wrap gap-2">
              {["Home", "Work", "University", "Other"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLabel(preset)}
                  className={`clay-pill px-3.5 py-1.5 text-xs font-semibold ${
                    label === preset
                      ? "bg-sky-50 text-[#0A66A6] border-sky-200"
                      : "text-zinc-600"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Recipient Name *
              </label>
              <input
                type="text"
                placeholder="Full name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Phone *</label>
              <input
                type="text"
                placeholder="+92 3XX XXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Locked Country, Province, City */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1 flex items-center gap-1">
                <Lock className="w-3 h-3 text-zinc-400" /> Country
              </label>
              <input
                type="text"
                value={LOCKED_COUNTRY_NAME}
                readOnly
                className="clay-input w-full px-3 py-2 text-sm bg-slate-100 text-zinc-600 font-semibold cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Province</label>
              <input
                type="text"
                value={LOCKED_PROVINCE}
                readOnly
                className="clay-input w-full px-3 py-2 text-sm bg-slate-100 text-zinc-600 font-semibold cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">City</label>
              <input
                type="text"
                value={LOCKED_CITY}
                readOnly
                className="clay-input w-full px-3 py-2 text-sm bg-slate-100 text-[#0A66A6] font-semibold cursor-not-allowed"
              />
            </div>
          </div>

          {/* Quetta Locality + Auto Postal Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Quetta Area / Locality *
              </label>
              <select
                value={locality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="clay-input w-full px-3.5 py-2.5 text-sm bg-white"
              >
                {QUETTA_LOCALITIES.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name} ({loc.postalCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="clay-input w-full px-3.5 py-2.5 text-sm font-mono font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">
              House #, Street, Area (Start typing for Quetta suggestions) *
            </label>
            <QuettaAddressAutocomplete
              value={line1}
              onChange={setLine1}
              onSelectLocality={(loc) => {
                setLocality(loc.name);
                setPostalCode(loc.postalCode);
              }}
              inputClassName="clay-input w-full pl-9 pr-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">
              Apartment, Floor, or Landmark
            </label>
            <input
              type="text"
              placeholder="Optional"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-600">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            Set as default delivery address
          </label>

          {msg && <p className="text-xs font-semibold text-[#65A30D]">{msg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="clay-btn-primary w-full py-3 px-5 text-xs font-semibold disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Quetta Address"}
          </button>
        </form>
      </div>
    </div>
  );
}

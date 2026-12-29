"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { formatDateLocal, formatMoney } from "@/lib/format";
import { QuettaAddressAutocomplete } from "@/components/QuettaAddressAutocomplete";
import {
  LIBRARY_PICKUP_INFO,
  LOCKED_CITY,
  LOCKED_COUNTRY_NAME,
  QUETTA_LOCALITIES,
} from "@/lib/quetta-locations";

export interface CardPlanOption {
  id: string;
  slug: string;
  name: string;
  duration_months: number;
  duration_days: number;
  price_minor: number;
  currency: string;
  badge: string | null;
  description: string | null;
}

export interface LibraryCardData {
  id: string;
  card_number: string;
  issued_at: string;
  expires_at: string;
  status: string;
  plan_id?: string | null;
  duration_days?: number | null;
  membership_status?: string;
  membership_started_at?: string | null;
  membership_expires_at?: string | null;
  membership_fee_minor?: number;
}

export interface CardProfileData {
  full_name: string | null;
  father_name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  address_line?: string | null;
  occupation: string | null;
  institution_name: string | null;
  student_id_number: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  preferred_loan_days: number | null;
  is_verified: boolean;
  avatar_asset_id: string | null;
}

export interface SavedAddressData {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  city: string;
  is_default: boolean;
}

export interface CardRequestRow {
  id: string;
  request_type?: "membership_3m" | "print_card";
  fee_minor: number;
  currency: string;
  fulfillment_method: "pickup" | "delivery";
  delivery_address: string | null;
  contact_phone: string | null;
  payment_status: "pending" | "paid";
  status: string;
  notes: string | null;
  created_at: string;
}

function isQuettaCity(city: string) {
  const c = city.trim().toLowerCase();
  return c === "quetta" || c === "کویته" || c === "کوئٹہ";
}

function CardBarcode({ value }: { value: string }) {
  const bars: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    bars.push((code % 3) + 1, ((code >> 2) % 2) + 1, ((code >> 4) % 3) + 1);
  }
  let x = 0;
  return (
    <svg viewBox="0 0 180 26" className="w-full h-6" aria-label={`Barcode ${value}`}>
      {bars.map((w, idx) => {
        const rectX = x;
        x += w + (idx % 2 === 0 ? 1.5 : 2.5);
        return idx % 2 === 0 ? (
          <rect key={idx} x={rectX} y={0} width={w} height={22} fill="#0F172A" rx={0.4} />
        ) : null;
      })}
    </svg>
  );
}

export function LibraryCardStudio({
  card,
  profile,
  kycStatus,
  loanDays,
  requests: initialRequests,
  savedAddresses,
  plans,
}: {
  card: LibraryCardData;
  profile: CardProfileData;
  kycStatus: string | null;
  loanDays: number;
  requests: CardRequestRow[];
  savedAddresses: SavedAddressData[];
  plans: CardPlanOption[];
}) {
  const router = useRouter();
  const defaultAddr = savedAddresses[0] ?? null;

  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    card.plan_id || plans[0]?.id || ""
  );
  const activePlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null;
  const planPriceText = activePlan
    ? formatMoney(activePlan.price_minor, activePlan.currency || "PKR")
    : formatMoney(50000, "PKR");
  const planMonths = activePlan?.duration_months ?? 3;

  const [requests, setRequests] = useState<CardRequestRow[]>(initialRequests);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"pickup" | "delivery">("pickup");
  const [contactPhone, setContactPhone] = useState(defaultAddr?.phone || profile.phone || "");
  const [deliveryCity, setDeliveryCity] = useState(defaultAddr?.city || profile.city || LOCKED_CITY);
  const [deliveryLocality, setDeliveryLocality] = useState(QUETTA_LOCALITIES[0].name);
  const [deliveryPostalCode, setDeliveryPostalCode] = useState(QUETTA_LOCALITIES[0].postalCode);
  const [deliveryAddress, setDeliveryAddress] = useState(
    defaultAddr?.line1 || profile.address_line || ""
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const kycApproved = kycStatus === "approved";
  const now = new Date();
  const isExpired = Boolean(
    card.membership_expires_at && new Date(card.membership_expires_at) <= now
  );
  const membershipActive =
    card.membership_status === "active" && card.status === "active" && !isExpired;
  const isPendingPayment = card.membership_status === "pending_payment";

  const cityEntered = deliveryCity.trim().length > 0;
  const quettaAllowed = !cityEntered || isQuettaCity(deliveryCity);

  const initials = (profile.full_name || profile.email || "GB")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleOrderCard(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!contactPhone.trim()) {
      setFeedback({ ok: false, text: "Please enter your contact phone number." });
      return;
    }
    if (fulfillmentMethod === "delivery" && (!deliveryCity.trim() || !deliveryAddress.trim())) {
      setFeedback({ ok: false, text: "Please enter your city and street address." });
      return;
    }
    if (fulfillmentMethod === "delivery" && !isQuettaCity(deliveryCity)) {
      setFeedback({
        ok: false,
        text: "This physical library card is only for Quetta. It is not needed or delivered in other cities.",
      });
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/account/card", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId: activePlan?.id,
        fulfillmentMethod,
        contactPhone,
        deliveryCity,
        deliveryAddress: `${deliveryAddress.trim()}, ${deliveryLocality} (${deliveryPostalCode})`,
        notes,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: json.error || "Could not submit card order." });
      return;
    }
    if (json.request) {
      setRequests([json.request, ...requests]);
    }
    setNotes("");
    setFeedback({
      ok: true,
      text: `Your ${activePlan?.name || `${planMonths}-Month Library Card`} (${planPriceText}) order has been submitted! Confirmation email sent.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-7">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #gulzar-printable-cards,
          #gulzar-printable-cards * {
            visibility: visible !important;
          }
          #gulzar-printable-cards {
            position: fixed !important;
            inset: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: flex-start !important;
            gap: 8mm !important;
            padding: 12mm !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .cr80-card {
            width: 85.6mm !important;
            height: 53.98mm !important;
            box-shadow: none !important;
            border: 0.3mm solid #cbd5e1 !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-sky-50/80 via-white to-rose-50/50 p-4 sm:p-6 border border-slate-100 shadow-[0_6px_20px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Quetta Library Membership · Rs. 500
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] mt-0.5">
            3-Month Library Card
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">
            Includes your <strong>Printed PVC Card</strong> + <strong>3 Months Free Home Borrowing</strong> in Quetta.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 clay-btn-primary text-xs sm:text-sm font-bold shrink-0"
        >
          <Printer className="w-4 h-4" />
          Print Card (85.6 × 54 mm)
        </button>
      </div>

      {/* Expiry Renewal Alert Banner */}
      {isExpired && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-sm text-rose-900">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong>Your 3-Month Library Card Has Expired!</strong>
              <div className="text-xs text-rose-700 mt-0.5">
                Expired on {formatDateLocal(card.membership_expires_at!)}. Please renew your Rs. 500 pass below to continue borrowing books home for free.
              </div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">
            EXPIRED · RENEW NOW
          </span>
        </div>
      )}

      {/* Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white p-3.5 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-md shrink-0 ${
              kycApproved
                ? "bg-gradient-to-br from-[#84CC16] to-[#65A30D]"
                : "bg-gradient-to-br from-[#FB923C] to-[#F15A24]"
            }`}
          >
            {kycApproved ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-500">Step 1 · KYC Verification</div>
            <div className="text-sm font-bold text-zinc-900 capitalize">
              {kycStatus ? kycStatus : "Not Submitted"}
            </div>
            {!kycApproved && (
              <Link
                href="/account/profile"
                className="text-[11px] font-semibold text-[#0A66A6] hover:underline"
              >
                Complete KYC in Profile →
              </Link>
            )}
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-md shrink-0 ${
              membershipActive
                ? "bg-gradient-to-br from-emerald-400 to-teal-600"
                : isExpired
                  ? "bg-gradient-to-br from-[#F43F5E] to-[#D91B5C]"
                  : "bg-gradient-to-br from-[#0095D9] to-[#0A66A6]"
            }`}
          >
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Step 2 · 3-Month Card (Rs. 500)</div>
            <div className="text-sm font-bold text-zinc-900">
              {membershipActive
                ? "Active — Free Home Borrowing"
                : isExpired
                  ? "Expired — Please Renew"
                  : isPendingPayment
                    ? "Pending Confirmation"
                    : "Inactive"}
            </div>
            {card.membership_started_at && card.membership_expires_at && (
              <div className="text-[11px] text-zinc-500">
                {formatDateLocal(card.membership_started_at)} →{" "}
                {formatDateLocal(card.membership_expires_at)}
              </div>
            )}
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EC4899] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Card Number &amp; Region</div>
            <div className="text-sm font-bold font-mono text-[#0A66A6]">{card.card_number}</div>
            <div className="text-[11px] text-zinc-500">Quetta Physical Library Only</div>
          </div>
        </div>
      </div>

      {/* CR80 Card Preview (Front & Back) */}
      <div className="clay-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            ISO/IEC 7810 ID-1 Standard · Exact Print Size 85.60 × 53.98 mm
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              membershipActive
                ? "bg-emerald-100 text-emerald-800"
                : isExpired
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800"
            }`}
          >
            {membershipActive
              ? "ACTIVE 3-MONTH PASS"
              : isExpired
                ? "EXPIRED — RENEW"
                : "PENDING ACTIVATION"}
          </span>
        </div>

        <div
          id="gulzar-printable-cards"
          className="flex flex-col xl:flex-row items-center justify-center gap-8 py-2"
        >
          {/* FRONT OF CARD */}
          <div className="cr80-card relative w-full max-w-[404px] aspect-[85.6/53.98] rounded-[16px] overflow-hidden bg-gradient-to-br from-[#071D36] via-[#0A4D82] to-[#0082C8] text-white shadow-[0_22px_45px_rgba(10,102,166,0.28)] flex flex-col justify-between select-none">
            <div className="h-2 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
            <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-12 w-36 h-36 rounded-full bg-[#00AEEF]/20 blur-xl pointer-events-none" />

            <div className="px-4 pt-2 flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-white p-1 flex items-center justify-center shadow-xs">
                  <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-full w-full object-contain" />
                </div>
                <div className="leading-tight">
                  <div className="font-serif text-sm font-bold tracking-wide text-white">
                    Gulzar Books
                  </div>
                  <div className="text-[7.5px] font-bold tracking-[0.2em] text-sky-200 uppercase">
                    3-MONTH LIBRARY PASS
                  </div>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider border ${
                  membershipActive
                    ? "bg-emerald-400/20 text-emerald-200 border-emerald-300/40"
                    : isExpired
                      ? "bg-rose-400/25 text-rose-200 border-rose-300/40"
                      : "bg-amber-400/20 text-amber-200 border-amber-300/40"
                }`}
              >
                {membershipActive ? "ACTIVE" : isExpired ? "EXPIRED" : kycApproved ? "KYC OK" : "LOCKED"}
              </span>
            </div>

            <div className="px-4 py-1.5 flex items-center gap-3.5 relative z-10">
              {profile.avatar_asset_id ? (
                <img
                  src={`/api/account/avatar?id=${profile.avatar_asset_id}`}
                  alt={profile.full_name || "Member"}
                  className="w-16 h-20 rounded-xl object-cover border-2 border-white/50 shadow-md shrink-0 bg-slate-800"
                />
              ) : (
                <div className="w-16 h-20 rounded-xl bg-white/15 border-2 border-white/40 text-white text-lg font-bold flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div>
                  <div className="text-[8px] uppercase tracking-widest text-sky-200/80 font-semibold">
                    Cardholder Name
                  </div>
                  <div className="font-serif text-sm font-bold text-white truncate">
                    {profile.full_name || "Gulzar Reader"}
                  </div>
                  {profile.father_name && (
                    <div className="text-[10px] text-sky-100/80 truncate">
                      S/O {profile.father_name}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px]">
                  <div>
                    <span className="text-sky-200/70 block text-[7.5px] uppercase">Card ID</span>
                    <span className="font-mono font-bold text-amber-300">{card.card_number}</span>
                  </div>
                  <div>
                    <span className="text-sky-200/70 block text-[7.5px] uppercase">Plan</span>
                    <span className="font-semibold text-white">
                      {planMonths} Months · {planPriceText}
                    </span>
                  </div>
                  <div className="col-span-2 truncate text-[9px] text-sky-100/90">
                    {[profile.city || "Quetta", profile.institution_name]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 pb-2.5 pt-1 border-t border-white/15 flex items-center justify-between text-[8.5px] text-sky-100/90 relative z-10">
              <span>
                Start:{" "}
                {card.membership_started_at
                  ? formatDateLocal(card.membership_started_at)
                  : "On Activation"}
              </span>
              <span>
                Expires:{" "}
                {card.membership_expires_at
                  ? formatDateLocal(card.membership_expires_at)
                  : `${planMonths} Months from Start`}
              </span>
            </div>
          </div>

          {/* BACK OF CARD */}
          <div className="cr80-card relative w-full max-w-[404px] aspect-[85.6/53.98] rounded-[16px] overflow-hidden bg-white border border-slate-200 shadow-[0_20px_40px_rgba(15,23,42,0.12)] flex flex-col justify-between select-none">
            <div className="h-7 w-full bg-[#071D36] text-white px-4 flex items-center justify-between text-[8.5px] font-semibold tracking-wider uppercase">
              <span>Gulzar Books Quetta · 3-Month Borrowing Pass</span>
              <span className="font-mono text-amber-300">{card.card_number}</span>
            </div>

            <div className="px-4 py-1.5 space-y-1.5 text-[9px] text-zinc-600">
              <ul className="space-y-0.5 list-disc list-inside leading-snug">
                <li>Valid for <strong>3 months</strong> of free physical book borrowing in Quetta.</li>
                <li>Active only after Student/Reader KYC approval &amp; Rs. 500 pass fee.</li>
                <li>Return borrowed books within {loanDays} days in clean condition.</li>
              </ul>

              <div className="grid grid-cols-2 gap-2 pt-0.5 text-[8.5px]">
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1">
                  <span className="block text-[7.5px] uppercase text-zinc-400">Emergency Contact</span>
                  <span className="font-semibold text-zinc-800 truncate block">
                    {profile.emergency_contact_name || "On file"}
                  </span>
                  <span className="font-mono text-zinc-500">
                    {profile.emergency_contact_phone || profile.phone || "—"}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1 flex flex-col justify-between">
                  <span className="block text-[7.5px] uppercase text-zinc-400">Authorized Seal</span>
                  <span className="font-serif italic text-[#0A66A6] font-bold">
                    Gulzar Books Quetta
                  </span>
                </div>
              </div>
            </div>

            <div className="px-4 pb-2">
              <CardBarcode value={card.card_number} />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Rs. 500 Order / Renewal Form + Request History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleOrderCard} className="lg:col-span-7 clay-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-zinc-900 flex items-center gap-2">
                {isExpired ? (
                  <RefreshCw className="w-5 h-5 text-[#D91B5C]" />
                ) : (
                  <BookOpenCheck className="w-5 h-5 text-[#65A30D]" />
                )}
                {isExpired
                  ? "Renew Library Card Plan"
                  : "Choose Your Library Card Plan"}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Includes your printed PVC card + free physical book borrowing in Quetta.
              </p>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-[#84CC16] to-[#65A30D] text-white text-sm font-bold shadow-sm">
              {planPriceText} / {planMonths} Months
            </div>
          </div>

          {/* 3, 6, 12 Month Database Plans */}
          {plans.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {plans.map((p) => {
                const selected = p.id === activePlan?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlanId(p.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all relative ${
                      selected
                        ? "border-[#0A66A6] bg-sky-50/75 ring-2 ring-[#0095D9]/25 shadow-sm"
                        : "border-slate-200 bg-white hover:border-sky-200"
                    }`}
                  >
                    {p.badge && (
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase mb-1.5 ${
                          p.duration_months === 12
                            ? "bg-rose-100 text-[#D91B5C]"
                            : p.duration_months === 6
                              ? "bg-lime-100 text-[#4D7C0F]"
                              : "bg-sky-100 text-[#0A66A6]"
                        }`}
                      >
                        {p.badge}
                      </span>
                    )}
                    <div className="font-serif font-bold text-sm text-zinc-900">
                      {p.duration_months} Months
                    </div>
                    <div className="text-lg font-extrabold text-[#0A66A6] mt-0.5">
                      {formatMoney(p.price_minor, p.currency || "PKR")}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {p.duration_days} days access + PVC card
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!kycApproved && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>KYC Required First:</strong> Your library card activates only after your Student/Reader KYC is approved.{" "}
                <Link href="/account/profile" className="font-bold underline text-[#0A66A6]">
                  Complete KYC in Profile →
                </Link>
              </div>
            </div>
          )}

          {/* Pickup vs Quetta-Only Delivery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFulfillmentMethod("pickup")}
              className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                fulfillmentMethod === "pickup"
                  ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                  : "border-slate-200 bg-white"
              }`}
            >
              <Store className="w-5 h-5 text-[#0A66A6] shrink-0" />
              <div>
                <div className="text-xs font-bold text-zinc-900">Store Pickup (Quetta)</div>
                <div className="text-[11px] text-zinc-500">Collect printed card at desk · Rs. 500</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFulfillmentMethod("delivery")}
              className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                fulfillmentMethod === "delivery"
                  ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                  : "border-slate-200 bg-white"
              }`}
            >
              <Truck className="w-5 h-5 text-[#F15A24] shrink-0" />
              <div>
                <div className="text-xs font-bold text-zinc-900">Home Delivery (Quetta Only)</div>
                <div className="text-[11px] text-zinc-500">Delivered in Quetta · Rs. 500</div>
              </div>
            </button>
          </div>

          {fulfillmentMethod === "pickup" && (
            <div className="rounded-2xl bg-sky-50/70 border border-sky-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#0A66A6] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0" />
                  {LIBRARY_PICKUP_INFO.name}
                </div>
                <div className="text-xs text-zinc-700">{LIBRARY_PICKUP_INFO.address}</div>
                <div className="text-[11px] text-zinc-500">
                  Hours: {LIBRARY_PICKUP_INFO.hours}
                </div>
              </div>
              <a
                href={LIBRARY_PICKUP_INFO.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-sky-200 text-[#0A66A6] text-xs font-bold shadow-xs hover:bg-sky-100/60 shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Google Map
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                Contact Phone *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+92 3XX XXXXXXX"
                  className="w-full pl-9 pr-3.5 py-2.5 clay-input text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                Optional Note
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pickup time or delivery note..."
                className="w-full px-3.5 py-2.5 clay-input text-sm"
              />
            </div>
          </div>

          {/* Smart Saved Address / New Address Boxes */}
          {fulfillmentMethod === "delivery" && (
            <div className="space-y-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4">
              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-700">
                    Saved Addresses:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setDeliveryCity(addr.city);
                          setDeliveryAddress(addr.line1);
                          if (addr.phone) setContactPhone(addr.phone);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#0A66A6] hover:bg-sky-50"
                      >
                        {addr.label} ({addr.city})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={LOCKED_COUNTRY_NAME}
                    readOnly
                    className="w-full px-3 py-2 clay-input text-sm bg-slate-100 text-zinc-600 font-semibold cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    City (Locked)
                  </label>
                  <input
                    type="text"
                    value={LOCKED_CITY}
                    readOnly
                    className="w-full px-3 py-2 clay-input text-sm bg-slate-100 text-[#0A66A6] font-semibold cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Quetta Area *
                  </label>
                  <select
                    value={deliveryLocality}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeliveryLocality(val);
                      const match = QUETTA_LOCALITIES.find((l) => l.name === val);
                      if (match) setDeliveryPostalCode(match.postalCode);
                    }}
                    className="w-full px-3 py-2 clay-input text-sm bg-white"
                  >
                    {QUETTA_LOCALITIES.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={deliveryPostalCode}
                    onChange={(e) => setDeliveryPostalCode(e.target.value)}
                    className="w-full px-3 py-2 clay-input text-sm bg-white font-mono font-semibold"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">
                    House #, Street, Area (Start typing for Quetta suggestions) *
                  </label>
                  <QuettaAddressAutocomplete
                    value={deliveryAddress}
                    onChange={setDeliveryAddress}
                    onSelectLocality={(loc) => {
                      setDeliveryLocality(loc.name);
                      setDeliveryPostalCode(loc.postalCode);
                    }}
                  />
                </div>
              </div>

              {!quettaAllowed && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    This physical library card is only required and delivered in{" "}
                    <strong>Quetta</strong>. In other cities, this card is not needed.
                  </span>
                </div>
              )}
            </div>
          )}

          {feedback && (
            <div
              className={`px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
                feedback.ok
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={
              !kycApproved ||
              submitting ||
              membershipActive ||
              (fulfillmentMethod === "delivery" && !quettaAllowed)
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 clay-btn-primary text-sm font-semibold disabled:opacity-50"
          >
            <BadgeCheck className="w-4 h-4" />
            {membershipActive
              ? "Library Card Currently Active"
              : submitting
                ? "Submitting Order..."
                : isExpired
                  ? `Renew ${planMonths}-Month Card — ${planPriceText}`
                  : `Order ${planMonths}-Month Card — ${planPriceText}`}
          </button>
        </form>

        {/* Request History */}
        <div className="lg:col-span-5 clay-surface p-6 space-y-4 self-start">
          <h2 className="font-serif text-lg font-semibold text-zinc-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#65A30D]" />
            Card Orders &amp; History ({requests.length})
          </h2>

          {requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-zinc-500">
              No card orders submitted yet. Complete KYC and order your Rs. 500 3-Month Card to get started.
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-zinc-900">
                      3-Month Card &amp; Print · {formatMoney(r.fee_minor, r.currency)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                          r.payment_status === "paid"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.payment_status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-[#0A66A6] font-semibold capitalize">
                        {r.status}
                      </span>
                    </div>
                  </div>
                  <div className="text-zinc-500">
                    {formatDateLocal(r.created_at)} ·{" "}
                    <span className="capitalize">{r.fulfillment_method}</span>
                  </div>
                  {r.delivery_address && (
                    <div className="text-zinc-600 truncate">To: {r.delivery_address}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, formatEditionLabel } from "@/lib/format";
import {
  LIBRARY_PICKUP_INFO,
  LOCKED_CITY,
  LOCKED_COUNTRY_NAME,
  QUETTA_LOCALITIES,
} from "@/lib/quetta-locations";
import { QuettaAddressAutocomplete } from "@/components/QuettaAddressAutocomplete";
import {
  AlertCircle,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Truck,
  UploadCloud,
  User,
} from "lucide-react";

interface CartItemRow {
  edition_id: string;
  quantity: number;
  editions: {
    id: string;
    format: string;
    price_minor: number;
    currency: string;
    books: {
      title: string;
      book_media?: Array<{ media_role: string; media_assets?: { object_key: string } | null }>;
    } | null;
  } | null;
}

interface QuoteResult {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  appliedPromotions: string[];
}

interface SavedAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  city: string;
  postal_code: string | null;
  is_default: boolean;
}

interface BankAccountInfo {
  id: string;
  bank_name: string;
  account_title: string;
  account_number: string;
  iban: string | null;
  branch_code: string | null;
  branch_name: string | null;
  swift_code: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  instructions: string | null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [loadingCart, setLoadingCart] = useState(true);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [currency, setCurrency] = useState("PKR");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"shipping" | "pickup">("shipping");
  const [paymentMethod, setPaymentMethod] = useState<"bank_transfer" | "cash_on_delivery">(
    "bank_transfer"
  );
  const [couponCode, setCouponCode] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  // Bank transfer & receipt upload state
  const [banks, setBanks] = useState<BankAccountInfo[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [evidenceAssetId, setEvidenceAssetId] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  // Address state (Pakistan / Quetta locked)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [locality, setLocality] = useState(QUETTA_LOCALITIES[0].name);
  const [postalCode, setPostalCode] = useState(QUETTA_LOCALITIES[0].postalCode);
  const [line1, setLine1] = useState("");

  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshQuote(
    cartItems: CartItemRow[],
    method: "shipping" | "pickup",
    code: string
  ) {
    if (cartItems.length === 0) return;
    const res = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cartItems.map((i) => ({ editionId: i.edition_id, quantity: i.quantity })),
        fulfillmentMethod: method,
        couponCode: code || undefined,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setQuote(json.quote);
      setCurrency(json.currency || "PKR");
    }
  }

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());

    Promise.all([
      fetch("/api/cart").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : { addresses: [] })),
      fetch("/api/account/me").then((r) => (r.ok ? r.json() : { user: null })),
      fetch("/api/banks").then((r) => (r.ok ? r.json() : { banks: [] })),
    ]).then(([cartJson, addrJson, meJson, bankJson]) => {
      setBanks((bankJson.banks ?? []) as BankAccountInfo[]);
      const list = cartJson.items ?? [];
      setItems(list);
      setLoadingCart(false);
      refreshQuote(list, fulfillmentMethod, couponCode);

      const addrs = (addrJson.addresses ?? []) as SavedAddress[];
      setSavedAddresses(addrs);
      if (addrs.length > 0) {
        const def = addrs.find((a) => a.is_default) ?? addrs[0];
        setRecipientName(def.recipient_name || "");
        setPhone(def.phone || "");
        setLine1(def.line1 || "");
        if (def.postal_code) setPostalCode(def.postal_code);
      } else if (meJson.user?.fullName) {
        setRecipientName(meJson.user.fullName);
      }
      if (meJson.user?.email) {
        setGuestEmail(meJson.user.email);
      }
    });
  }, []);

  const hasPhysical = items.some(
    (i) => i.editions?.format !== "ebook_pdf" && i.editions?.format !== "ebook_epub"
  );
  const hasDigital = items.some(
    (i) => i.editions?.format === "ebook_pdf" || i.editions?.format === "ebook_epub"
  );

  async function uploadReceipt(file: File) {
    setUploadingReceipt(true);
    setError(null);
    try {
      const initRes = await fetch("/api/uploads/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "payment_evidence",
          filename: file.name,
          mimeType: file.type || "image/jpeg",
          sizeBytes: file.size,
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) {
        setError(initJson.error || "Please sign in to upload a payment receipt.");
        setUploadingReceipt(false);
        return;
      }

      const putRes = await fetch(initJson.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      if (!putRes.ok) {
        setError("Failed to upload receipt file.");
        setUploadingReceipt(false);
        return;
      }

      const completeRes = await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: initJson.sessionId,
          filename: file.name,
          sizeBytes: file.size,
        }),
      });
      const completeJson = await completeRes.json();
      if (!completeRes.ok) {
        setError(completeJson.error || "Failed to finalize receipt upload.");
        setUploadingReceipt(false);
        return;
      }

      setEvidenceAssetId(completeJson.asset.id);
      setReceiptFileName(file.name);
    } finally {
      setUploadingReceipt(false);
    }
  }

  function copyValue(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const fullLine1 = line1.trim().includes(locality)
      ? `${line1.trim()} (${postalCode})`
      : `${line1.trim()}, ${locality} (${postalCode})`;

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ editionId: i.edition_id, quantity: i.quantity })),
        fulfillmentMethod: hasPhysical ? fulfillmentMethod : "digital_only",
        paymentMethod,
        couponCode: couponCode || undefined,
        guestEmail: guestEmail || undefined,
        customerNote: customerNote || undefined,
        evidenceAssetId: evidenceAssetId || undefined,
        idempotencyKey,
        shippingAddress:
          hasPhysical && fulfillmentMethod === "shipping"
            ? {
                recipientName,
                phone,
                line1: fullLine1,
                city: LOCKED_CITY,
                postalCode,
                country: LOCKED_COUNTRY_NAME,
              }
            : null,
      }),
    });

    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      setError(json.error || "Checkout failed");
      return;
    }

    window.dispatchEvent(new Event("gulzar:counts-changed"));
    router.push(`/account/orders/${json.order.id}`);
  }

  if (loadingCart) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-zinc-500">
        Loading checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="clay-surface p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#0A66A6] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-zinc-900">Your cart is empty</h1>
          <p className="text-sm text-zinc-500">
            Explore Gulzar Books catalog and add your favorite titles before checking out.
          </p>
          <Link href="/books" className="inline-block px-6 py-3 clay-btn-primary text-sm font-semibold">
            Browse Books
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Secure Checkout · Pakistan (PKR)
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141414] mt-0.5">
            Complete Your Order
          </h1>
        </div>
        <Link
          href="/cart"
          className="text-xs font-semibold text-[#0A66A6] hover:underline self-start sm:self-auto"
        >
          ← Back to Cart
        </Link>
      </div>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {hasPhysical && (
            <div className="clay-surface p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-zinc-900">
                    Delivery Method
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Choose Quetta courier delivery or free pickup at Shahid Muntazari Library.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentMethod("shipping");
                    refreshQuote(items, "shipping", couponCode);
                  }}
                  className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    fulfillmentMethod === "shipping"
                      ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <Truck className="w-5 h-5 text-[#0A66A6] shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-zinc-900">Quetta Home Delivery</div>
                    <div className="text-xs text-zinc-500">Doorstep delivery across Quetta</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentMethod("pickup");
                    refreshQuote(items, "pickup", couponCode);
                  }}
                  className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    fulfillmentMethod === "pickup"
                      ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <Store className="w-5 h-5 text-[#65A30D] shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-zinc-900">Store Pickup (Free)</div>
                    <div className="text-xs text-zinc-500">Shahid Muntazari Library</div>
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

              {fulfillmentMethod === "shipping" && (
                <div className="space-y-4 pt-1">
                  {savedAddresses.length > 0 && (
                    <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-2">
                      <div className="text-xs font-semibold text-zinc-600">
                        Quick Fill from Saved Addresses:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setRecipientName(addr.recipient_name);
                              setPhone(addr.phone);
                              setLine1(addr.line1);
                              if (addr.postal_code) setPostalCode(addr.postal_code);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0A66A6] hover:bg-sky-50 shadow-2xs"
                          >
                            {addr.label} · {addr.recipient_name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1">
                        Recipient Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Full name"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          required
                          className="clay-input w-full pl-9 pr-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="+92 3XX XXXXXXX"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                          className="clay-input w-full pl-9 pr-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-zinc-400" /> Country
                      </label>
                      <input
                        type="text"
                        value={LOCKED_COUNTRY_NAME}
                        readOnly
                        className="clay-input w-full px-3 py-2.5 text-sm bg-slate-100 text-zinc-600 font-semibold cursor-not-allowed"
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
                        className="clay-input w-full px-3 py-2.5 text-sm bg-slate-100 text-[#0A66A6] font-semibold cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 mb-1">
                        Quetta Area *
                      </label>
                      <select
                        value={locality}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLocality(val);
                          const match = QUETTA_LOCALITIES.find((l) => l.name === val);
                          if (match) setPostalCode(match.postalCode);
                        }}
                        className="clay-input w-full px-3 py-2.5 text-sm bg-white"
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
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="clay-input w-full px-3 py-2.5 text-sm font-mono font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">
                      House #, Street, Area (Start typing for Quetta suggestions) *
                    </label>
                    <QuettaAddressAutocomplete
                      value={line1}
                      onChange={setLine1}
                      onSelectLocality={(loc) => {
                        setLocality(loc.name);
                        setPostalCode(loc.postalCode);
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Contact & Payment */}
          <div className="clay-surface p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white text-xs font-bold flex items-center justify-center">
                {hasPhysical ? "2" : "1"}
              </span>
              <div>
                <h2 className="font-serif text-xl font-semibold text-zinc-900">
                  Contact &amp; Payment Method
                </h2>
                <p className="text-xs text-zinc-500">
                  Order confirmation and invoice will be sent to your email.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Receipt Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="reader@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="clay-input w-full pl-9 pr-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Order Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Delivery timing or gift note..."
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("bank_transfer")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  paymentMethod === "bank_transfer"
                    ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                    : "border-zinc-200 bg-white"
                }`}
              >
                <Building2 className="w-5 h-5 text-[#0A66A6] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-zinc-900">Bank Transfer</div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    Transfer to our bank account below &amp; upload your receipt.
                  </div>
                </div>
              </button>

              {hasPhysical && !hasDigital && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash_on_delivery")}
                  className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                    paymentMethod === "cash_on_delivery"
                      ? "border-[#0A66A6] bg-sky-50/70 ring-2 ring-[#0095D9]/25"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <Banknote className="w-5 h-5 text-[#65A30D] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-zinc-900">
                      Cash on Delivery / Store Cash
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      Pay in PKR when collecting or receiving your books.
                    </div>
                  </div>
                </button>
              )}
            </div>

            {paymentMethod === "bank_transfer" && (
              <div className="rounded-2xl border border-sky-200/80 bg-sky-50/45 p-4 sm:p-5 space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0A66A6]">
                    Bank Transfer Details
                  </div>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Transfer your exact PKR order total to the bank account below, then upload your transfer receipt.
                  </p>
                </div>

                {banks.length === 0 ? (
                  <div className="text-xs text-zinc-500">
                    Bank details will be provided on your order confirmation page.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {banks.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-3 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div>
                            <div className="font-serif text-base font-bold text-[#0A66A6]">
                              {b.bank_name}
                            </div>
                            <div className="text-xs font-semibold text-zinc-800">
                              Account Holder: {b.account_title}
                            </div>
                          </div>
                          {b.branch_code && (
                            <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0A66A6] font-mono text-xs font-bold">
                              Branch #{b.branch_code}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="rounded-xl bg-slate-50 px-3 py-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[10px] text-zinc-400 block">
                                Account Number
                              </span>
                              <span className="font-mono font-bold text-zinc-900 break-all">
                                {b.account_number}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyValue(`${b.id}-acc`, b.account_number)}
                              className="p-1.5 rounded-lg hover:bg-white text-[#0A66A6] shrink-0"
                              title="Copy Account Number"
                            >
                              {copiedKey === `${b.id}-acc` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          {b.iban && (
                            <div className="rounded-xl bg-slate-50 px-3 py-2 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-[10px] text-zinc-400 block">
                                  IBAN (International)
                                </span>
                                <span className="font-mono font-bold text-[#0A66A6] break-all">
                                  {b.iban}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => copyValue(`${b.id}-iban`, b.iban!)}
                                className="p-1.5 rounded-lg hover:bg-white text-[#0A66A6] shrink-0"
                                title="Copy IBAN"
                              >
                                {copiedKey === `${b.id}-iban` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          )}

                          {b.branch_name && (
                            <div className="rounded-xl bg-slate-50 px-3 py-2">
                              <span className="text-[10px] text-zinc-400 block">Branch Name</span>
                              <span className="font-semibold text-zinc-800">{b.branch_name}</span>
                            </div>
                          )}

                          {b.swift_code && (
                            <div className="rounded-xl bg-slate-50 px-3 py-2 flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] text-zinc-400 block">SWIFT Code</span>
                                <span className="font-mono font-bold text-zinc-800">
                                  {b.swift_code}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => copyValue(`${b.id}-swift`, b.swift_code!)}
                                className="p-1.5 rounded-lg hover:bg-white text-[#0A66A6] shrink-0"
                                title="Copy SWIFT Code"
                              >
                                {copiedKey === `${b.id}-swift` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {(b.contact_phone || b.contact_email) && (
                          <div className="flex flex-wrap gap-3 text-[11px] text-zinc-500 pt-1">
                            {b.contact_phone && <span>Phone: {b.contact_phone}</span>}
                            {b.contact_email && <span>Email: {b.contact_email}</span>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Receipt Upload */}
                <div className="rounded-2xl bg-white border border-dashed border-sky-300 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
                      <UploadCloud className="w-4 h-4 text-[#0A66A6]" />
                      Upload Transfer Receipt / Screenshot
                    </div>
                    {receiptFileName && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <FileCheck2 className="w-4 h-4" />
                        {receiptFileName}
                      </span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    disabled={uploadingReceipt}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadReceipt(file);
                    }}
                    className="block w-full text-xs text-zinc-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-[#0A66A6] hover:file:bg-sky-100"
                  />
                  {uploadingReceipt && (
                    <div className="text-xs text-[#0A66A6] font-medium">
                      Uploading receipt securely to Cloudflare R2...
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 clay-surface p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <h2 className="font-serif text-xl font-semibold text-zinc-900">Order Summary</h2>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-bold">
              {items.reduce((s, i) => s + i.quantity, 0)} item(s)
            </span>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map((it) => (
              <div
                key={it.edition_id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/80 p-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-zinc-900 truncate">
                    {it.quantity}× {it.editions?.books?.title}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {formatEditionLabel(it.editions?.format ?? "")}
                  </div>
                </div>
                <span className="font-bold text-sm text-zinc-900 shrink-0">
                  {formatMoney(
                    (it.editions?.price_minor ?? 0) * it.quantity,
                    it.editions?.currency ?? currency
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Coupon code (e.g. GULZAR10)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="clay-input w-full pl-9 pr-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => refreshQuote(items, fulfillmentMethod, couponCode)}
              className="px-4 py-2.5 clay-pill text-xs font-bold text-[#0A66A6] hover:bg-sky-50"
            >
              Apply
            </button>
          </div>

          {quote && (
            <div className="border-t border-zinc-100 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-medium">{formatMoney(quote.subtotalMinor, currency)}</span>
              </div>
              {quote.discountMinor > 0 && (
                <div className="flex justify-between text-[#65A30D] font-semibold">
                  <span>Discount</span>
                  <span>−{formatMoney(quote.discountMinor, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Delivery</span>
                <span className="font-medium">
                  {quote.shippingMinor === 0 ? "Free" : formatMoney(quote.shippingMinor, currency)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-lg text-[#0A66A6] pt-3 border-t border-zinc-100">
                <span>Total</span>
                <span>{formatMoney(quote.totalMinor, currency)}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="clay-btn-primary w-full py-3.5 px-6 font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? "Placing Order..." : "Place Order Now"}
          </button>

          <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#65A30D]" />
            <span>Protected by Gulzar Books · Instant Email Receipt</span>
          </div>
        </div>
      </form>
    </div>
  );
}

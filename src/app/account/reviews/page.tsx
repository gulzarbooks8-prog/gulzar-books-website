"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatDateLocal } from "@/lib/format";
import { Star, MessageSquare, CheckCircle2, Clock } from "lucide-react";

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  created_at: string;
  books: { title: string; slug: string } | null;
}

interface BookOption {
  id: string;
  title: string;
}

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Masterpiece",
};

export default function AccountReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [books, setBooks] = useState<BookOption[]>([]);
  const [bookId, setBookId] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: revRows }, { data: bookRows }] = await Promise.all([
      supabase.from("reviews").select("*, books (title, slug)").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("books").select("id, title").eq("status", "published").order("title").limit(100),
    ]);
    setReviews((revRows as unknown as ReviewRow[]) ?? []);
    const bList = (bookRows as BookOption[]) ?? [];
    setBooks(bList);
    if (bList.length > 0 && !bookId) setBookId(bList[0].id);
  }

  useEffect(() => {
    load();
  }, []);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!bookId) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, rating, title, body }),
    });
    setBusy(false);
    if (res.ok) {
      setTitle("");
      setBody("");
      setMsg("Review submitted for moderation!");
      load();
    } else {
      setMsg("Could not submit review.");
    }
  }

  const approvedCount = reviews.filter((r) => r.status === "approved").length;
  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">My Reviews</h1>
        <p className="text-sm text-zinc-600 mt-0.5">
          Share your thoughts on books you have read and track moderation status.
        </p>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#0A66A6]">
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Total</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#0A66A6] mt-1">{reviews.length}</div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#4D7C0F]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Published</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#4D7C0F] mt-1">{approvedCount}</div>
        </div>
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-600">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Avg ({pendingCount})</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-600 mt-1">{avgRating} ★</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Submitted Reviews */}
        <div className="xl:col-span-7 space-y-3">
          {reviews.length === 0 ? (
            <div className="clay-surface p-12 text-center space-y-2">
              <Star className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="font-serif text-xl font-semibold">No reviews written yet</h2>
              <p className="text-sm text-zinc-500">
                Use the form on the right to rate and review any book from the Gulzar Books catalog.
              </p>
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="clay-card p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/books/${r.books?.slug ?? ""}`}
                    className="font-serif font-semibold text-lg text-[#141414] hover:text-[#0A66A6]"
                  >
                    {r.books?.title}
                  </Link>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                      r.status === "approved"
                        ? "bg-lime-50 text-[#4D7C0F]"
                        : r.status === "rejected"
                          ? "bg-rose-50 text-[#D91B5C]"
                          : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                  <span className="text-xs text-zinc-400 ml-2">{formatDateLocal(r.created_at)}</span>
                </div>
                {r.title && <div className="text-sm font-semibold text-[#141414]">{r.title}</div>}
                {r.body && <p className="text-sm text-zinc-600 leading-relaxed">{r.body}</p>}
              </div>
            ))
          )}
        </div>

        {/* Right: Write a Review Form */}
        <form onSubmit={submitReview} className="xl:col-span-5 clay-surface p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#141414] pb-2 border-b border-zinc-100">
            Write a Book Review
          </h2>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Select Book</label>
            <select
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>{b.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">
              Your Rating: <span className="font-semibold text-[#0A66A6]">{RATING_LABELS[rating]}</span>
            </label>
            <div className="flex items-center gap-2 pt-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1 transition hover:scale-110"
                  aria-label={`${n} stars`}
                >
                  <Star className={`w-7 h-7 ${n <= rating ? "text-amber-400 fill-amber-400" : "text-zinc-300"}`} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Headline (optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your impression..."
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Your Review *</label>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What did you enjoy or learn from this book?"
              required
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {msg && <p className="text-xs font-semibold text-[#65A30D]">{msg}</p>}

          <button type="submit" disabled={busy} className="clay-btn-primary w-full py-3 px-5 text-xs font-semibold">
            {busy ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </div>
    </div>
  );
}

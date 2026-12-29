"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Loader2, ArrowRight } from "lucide-react";
import { formatMoney, formatEditionLabel } from "@/lib/format";

interface SearchHit {
  id: string;
  title: string;
  slug: string;
  editions: Array<{ format: string; price_minor: number; currency: string; status: string; is_sellable: boolean }>;
  book_contributors: Array<{ authors: { name: string } | null }>;
  book_media: Array<{ media_role: string; media_assets: { object_key: string } | null }>;
}

export function LiveSearchBar({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/books?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const json = await res.json();
          setHits((json.books ?? []).slice(0, 6));
          setOpen(true);
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={onSubmit} className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-3" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (hits.length > 0) setOpen(true);
          }}
          placeholder="Search title, author, ISBN..."
          className="clay-input w-full pl-11 pr-10 py-2.5 text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#0095D9]"
        />
        {loading && (
          <Loader2 className="w-4 h-4 text-[#0095D9] animate-spin absolute right-3.5 top-3" />
        )}
      </form>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 clay-surface p-2 z-50 max-h-[420px] overflow-y-auto">
          {hits.length === 0 && !loading ? (
            <div className="p-4 text-center text-xs text-zinc-500">
              No books found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {hits.map((b) => {
                const coverKey = b.book_media?.find((m) => m.media_role === "cover")?.media_assets?.object_key;
                const author = b.book_contributors?.[0]?.authors?.name;
                const pubEd = b.editions?.find((e) => e.status === "published");
                return (
                  <Link
                    key={b.id}
                    href={`/books/${b.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-sky-50/60 transition"
                  >
                    <div className="w-10 aspect-[2/3] rounded-lg bg-zinc-100 overflow-hidden shrink-0">
                      {coverKey && (
                        <img
                          src={`/api/media/${coverKey}`}
                          alt={b.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-serif font-semibold text-sm text-[#141414] truncate">
                        {b.title}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">
                        {author || "Gulzar Books"}
                        {pubEd ? ` · ${formatEditionLabel(pubEd.format)}` : ""}
                      </div>
                    </div>
                    {pubEd && pubEd.is_sellable && (
                      <div className="text-xs font-bold text-[#0A66A6] shrink-0">
                        {formatMoney(pubEd.price_minor, pubEd.currency)}
                      </div>
                    )}
                  </Link>
                );
              })}
              <Link
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-[#0A66A6] hover:underline"
              >
                See all results for &ldquo;{query}&rdquo;
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

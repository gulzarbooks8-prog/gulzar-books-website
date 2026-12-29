import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal, formatEditionLabel } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";
import { Download, BookOpen, ShieldCheck } from "lucide-react";

export default async function AccountLibraryPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: entitlements }, { data: downloads }] = await Promise.all([
    supabase
      .from("digital_entitlements")
      .select("*, editions (format, books (title, slug, book_media (media_role, media_assets (object_key))))")
      .eq("user_id", user!.id)
      .order("granted_at", { ascending: false }),
    supabase
      .from("download_events")
      .select("id, outcome, reason, created_at, editions (books (title))")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">My Digital Library</h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Access your licensed PDF and EPUB books with secure, time-limited private R2 links.
          </p>
        </div>
        <Link href="/books?format=ebook_pdf" className="clay-btn-primary px-5 py-2.5 text-xs font-semibold self-start">
          Browse eBooks
        </Link>
      </div>

      {(entitlements ?? []).length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#0095D9] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">Your digital shelf is empty</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Purchased PDF and EPUB editions appear here automatically as soon as payment is confirmed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(entitlements ?? []).map((ent) => {
            const ed = ent.editions as unknown as {
              format: string;
              books?: {
                title: string;
                slug: string;
                book_media?: Array<{ media_role: string; media_assets?: { object_key: string } | null }>;
              } | null;
            } | null;
            const cover = ed?.books?.book_media?.find((m) => m.media_role === "cover");
            const coverUrl = cover?.media_assets?.object_key
              ? getPublicMediaUrl(cover.media_assets.object_key)
              : null;

            return (
              <div key={ent.id} className="clay-card p-5 flex gap-4 items-center">
                <div className="w-16 aspect-[2/3] rounded-xl bg-sky-50 overflow-hidden shrink-0">
                  {coverUrl ? (
                    <img src={coverUrl} alt={ed?.books?.title ?? ""} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-serif text-[#0A66A6] p-1 text-center">
                      eBook
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <Link
                      href={`/books/${ed?.books?.slug ?? ""}`}
                      className="font-serif font-semibold text-base text-[#141414] hover:text-[#0A66A6] line-clamp-1"
                    >
                      {ed?.books?.title ?? "eBook"}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-[#0A66A6]">
                        {formatEditionLabel(ed?.format ?? "")}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#65A30D]">
                        <ShieldCheck className="w-3 h-3" /> v{ent.file_version} · {ent.status}
                      </span>
                    </div>
                  </div>

                  {ent.status === "active" ? (
                    <a
                      href={`/api/library/${ent.id}/download`}
                      className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download eBook
                    </a>
                  ) : (
                    <span className="text-xs text-[#D91B5C] font-semibold capitalize">{ent.status}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(downloads ?? []).length > 0 && (
        <section className="clay-surface p-6 space-y-3">
          <h2 className="font-serif text-lg font-semibold">Recent Download Activity</h2>
          <ul className="divide-y divide-zinc-100 text-sm">
            {(downloads ?? []).map((d) => (
              <li key={d.id} className="py-2.5 flex items-center justify-between">
                <span>{(d.editions as unknown as { books?: { title: string } | null } | null)?.books?.title ?? "eBook"}</span>
                <span className="text-xs text-zinc-500">
                  <span className="capitalize font-medium text-[#65A30D]">{d.outcome}</span> · {formatDateLocal(d.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

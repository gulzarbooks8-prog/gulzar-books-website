import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";

async function NewsContent() {
  await connection();
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("posts")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">News &amp; Articles</h1>
      {(posts ?? []).length === 0 ? (
        <p className="text-sm text-zinc-500">No news articles published yet.</p>
      ) : (
        <div className="space-y-6">
          {(posts ?? []).map((p) => (
            <article key={p.id} className="clay-surface p-6 space-y-2">
              <div className="text-xs text-zinc-500">{formatDateLocal(p.published_at)}</div>
              <h2 className="font-serif text-2xl font-semibold">{p.title}</h2>
              <p className="text-sm text-zinc-700 whitespace-pre-wrap leading-relaxed">{p.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function NewsPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading news...</div>}>
      <NewsContent />
    </Suspense>
  );
}

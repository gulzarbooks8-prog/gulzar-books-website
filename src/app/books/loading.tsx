export default function BooksLoading() {
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-6 animate-pulse">
      <div className="h-9 w-56 rounded-2xl bg-zinc-100" />
      <div className="clay-surface h-16 w-full bg-zinc-50" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="clay-card overflow-hidden">
            <div className="aspect-[2/3] bg-zinc-100" />
            <div className="p-4 space-y-2">
              <div className="h-4 w-3/4 rounded bg-zinc-100" />
              <div className="h-3 w-1/2 rounded bg-zinc-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

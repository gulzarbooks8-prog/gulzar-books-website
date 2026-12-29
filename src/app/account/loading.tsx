export default function AccountLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="clay-surface h-32 w-full bg-zinc-50" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="clay-card h-28 bg-zinc-50" />
        ))}
      </div>
      <div className="clay-surface h-64 w-full bg-zinc-50" />
    </div>
  );
}

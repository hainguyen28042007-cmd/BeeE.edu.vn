export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <div className="h-28 border-b border-[var(--border-default)] bg-[var(--bg-surface)]" />
      <main className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      </main>
    </div>
  );
}

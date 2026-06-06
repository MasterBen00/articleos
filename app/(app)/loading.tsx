export default function AppLoading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="mb-8 space-y-3">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="mb-8 h-24 animate-pulse rounded-xl border bg-muted/60" />
      <div className="mb-6 h-20 animate-pulse rounded-xl border bg-muted/60" />
      <div className="space-y-3">
        <div className="h-28 animate-pulse rounded-xl border bg-muted/60" />
        <div className="h-28 animate-pulse rounded-xl border bg-muted/60" />
        <div className="h-28 animate-pulse rounded-xl border bg-muted/60" />
      </div>
    </main>
  );
}

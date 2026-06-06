export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-10">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-24 animate-pulse rounded-xl border bg-muted/60" />
      <div className="space-y-3">
        <div className="h-24 animate-pulse rounded-xl border bg-muted/60" />
        <div className="h-24 animate-pulse rounded-xl border bg-muted/60" />
        <div className="h-24 animate-pulse rounded-xl border bg-muted/60" />
      </div>
    </main>
  );
}

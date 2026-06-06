import type { LabelCount } from "@/lib/dashboard/queries";

/** A simple horizontal bar list (no chart lib). */
export function BarList({
  title,
  items,
  empty,
}: {
  title: string;
  items: LabelCount[];
  empty: string;
}) {
  const max = items.reduce((m, i) => Math.max(m, i.count), 0) || 1;
  return (
    <div className="rounded-lg border p-4">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((it) => (
            <li key={it.label} className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate text-sm" title={it.label}>
                {it.label}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.round((it.count / max) * 100)}%` }}
                />
              </div>
              <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                {it.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

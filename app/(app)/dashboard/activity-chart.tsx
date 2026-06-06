import type { DayCount } from "@/lib/dashboard/activity";

/** A small column chart of articles saved per day (no chart lib). */
export function ActivityChart({ activity }: { activity: DayCount[] }) {
  const max = activity.reduce((m, d) => Math.max(m, d.count), 0) || 1;
  const total = activity.reduce((s, d) => s + d.count, 0);

  return (
    <div className="rounded-lg border p-4">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">
        Saved in the last 14 days ({total})
      </h2>
      <div className="flex h-24 items-end gap-1">
        {activity.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count}`}
            className="flex-1 rounded-t bg-primary/70"
            style={{ height: `${Math.max(2, Math.round((d.count / max) * 100))}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{activity[0]?.date.slice(5)}</span>
        <span>{activity[activity.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}

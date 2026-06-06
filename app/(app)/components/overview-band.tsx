import type { LibraryStats } from "@/lib/articles/queries";
import { formatReadTime } from "@/lib/reading/progress";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col">
      <span className="text-lg font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function OverviewBand({ stats }: { stats: LibraryStats }) {
  if (stats.total === 0) return null;
  return (
    <div className="mb-8 grid grid-cols-3 gap-4 rounded-lg border p-4 sm:grid-cols-6">
      <Stat label="Saved" value={stats.total} />
      <Stat label="Unread" value={stats.unread} />
      <Stat label="Reading" value={stats.reading} />
      <Stat label="Read" value={stats.read} />
      <Stat label="This week" value={stats.addedThisWeek} />
      <Stat label="Time read" value={formatReadTime(stats.totalReadSeconds)} />
    </div>
  );
}

export interface DayCount {
  date: string; // YYYY-MM-DD
  count: number;
}

/**
 * Expand sparse per-day counts into a continuous series of the last `days` days
 * ending on `today` (YYYY-MM-DD), filling gaps with 0. Oldest → newest. Pure.
 */
export function fillDailyCounts(
  rows: DayCount[],
  days: number,
  today: string,
): DayCount[] {
  const map = new Map(rows.map((r) => [r.date, r.count]));
  const end = new Date(`${today}T00:00:00Z`);
  const out: DayCount[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, count: map.get(key) ?? 0 });
  }
  return out;
}

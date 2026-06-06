import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { getLibraryStats, type LibraryStats } from "@/lib/articles/queries";
import { fillDailyCounts, type DayCount } from "./activity";

export interface LabelCount {
  label: string;
  count: number;
}

export interface DashboardData {
  stats: LibraryStats;
  activity: DayCount[]; // last 14 days
  categories: LabelCount[];
  sources: LabelCount[];
  tags: LabelCount[];
}

const ACTIVITY_DAYS = 14;

function rowsOf<T>(result: unknown): T[] {
  // postgres-js driver returns an array; be defensive about shape.
  if (Array.isArray(result)) return result as T[];
  const rows = (result as { rows?: unknown }).rows;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

/** Everything the dashboard needs, scoped to the user. */
export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [stats, activityRaw, categories, sources, tags] = await Promise.all([
    getLibraryStats(userId),

    db.execute(sql`
      select to_char(date_trunc('day', ${articles.createdAt}), 'YYYY-MM-DD') as date,
             count(*)::int as count
      from ${articles}
      where ${articles.userId} = ${userId}
        and ${articles.deletedAt} is null
        and ${articles.createdAt} > now() - interval '14 days'
      group by 1`),

    db.execute(sql`
      select ${articles.category} as label, count(*)::int as count
      from ${articles}
      where ${articles.userId} = ${userId} and ${articles.deletedAt} is null
        and ${articles.category} is not null
      group by 1 order by count desc limit 8`),

    db.execute(sql`
      select coalesce(${articles.siteName}, 'Unknown') as label, count(*)::int as count
      from ${articles}
      where ${articles.userId} = ${userId} and ${articles.deletedAt} is null
      group by 1 order by count desc limit 8`),

    db.execute(sql`
      select tag as label, count(*)::int as count
      from ${articles}, jsonb_array_elements_text(${articles.tags}) as tag
      where ${articles.userId} = ${userId} and ${articles.deletedAt} is null
        and ${articles.tags} is not null
      group by 1 order by count desc limit 12`),
  ]);

  const norm = (r: unknown): LabelCount => {
    const row = r as { label: string; count: number | string };
    return { label: String(row.label), count: Number(row.count) };
  };

  const today = new Date().toISOString().slice(0, 10);
  const activity = fillDailyCounts(
    rowsOf<{ date: string; count: number | string }>(activityRaw).map((r) => ({
      date: String(r.date),
      count: Number(r.count),
    })),
    ACTIVITY_DAYS,
    today,
  );

  return {
    stats,
    activity,
    categories: rowsOf(categories).map(norm),
    sources: rowsOf(sources).map(norm),
    tags: rowsOf(tags).map(norm),
  };
}

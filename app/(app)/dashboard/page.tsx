import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDashboardData } from "@/lib/dashboard/queries";
import { formatReadTime } from "@/lib/reading/progress";
import { BarList } from "./bar-list";
import { ActivityChart } from "./activity-chart";

export const dynamic = "force-dynamic";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { stats, activity, categories, sources, tags } = await getDashboardData(
    session.user.id,
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          An overview of your reading.
        </p>
      </header>

      {stats.total === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No data yet. Save some articles to see your dashboard.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Saved" value={stats.total} />
            <Stat label="Unread" value={stats.unread} />
            <Stat label="Reading" value={stats.reading} />
            <Stat label="Read" value={stats.read} />
            <Stat label="Favorites" value={stats.favorites} />
            <Stat label="Time read" value={formatReadTime(stats.totalReadSeconds)} />
          </section>

          <ActivityChart activity={activity} />

          <section className="grid gap-4 md:grid-cols-2">
            <BarList title="Top categories" items={categories} empty="No categories yet — analyze some articles." />
            <BarList title="Top sources" items={sources} empty="No sources yet." />
          </section>

          <BarList title="Top tags" items={tags} empty="No tags yet — analyze some articles." />
        </div>
      )}

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

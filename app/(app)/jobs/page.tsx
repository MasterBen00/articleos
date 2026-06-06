import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  drainJobsAction,
  rescueJobsAction,
  retryJobAction,
} from "@/lib/jobs/actions";
import { getJobStats, listRecentJobs } from "@/lib/jobs/queries";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const [stats, recent] = await Promise.all([getJobStats(), listRecentJobs()]);
  const statuses = ["pending", "retry", "running", "failed", "completed"];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Background enrichment queue status and recovery controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={drainJobsAction}>
            <Button type="submit" size="sm" variant="secondary">
              Drain due jobs
            </Button>
          </form>
          <form action={rescueJobsAction}>
            <Button type="submit" size="sm" variant="outline">
              Rescue stale
            </Button>
          </form>
        </div>
      </header>

      <section className="mb-6 grid gap-2 sm:grid-cols-5">
        {statuses.map((status) => (
          <div key={status} className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground">{status}</p>
            <p className="mt-1 text-2xl font-semibold">{stats[status] ?? 0}</p>
          </div>
        ))}
      </section>

      <section className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="p-3">Job</th>
              <th className="p-3">Status</th>
              <th className="p-3">Attempts</th>
              <th className="p-3">Next run</th>
              <th className="p-3">Error</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((job) => (
              <tr key={job.id} className="border-b last:border-0">
                <td className="p-3">
                  <span className="block font-medium">{job.kind}</span>
                  <span className="text-xs text-muted-foreground">{job.id}</span>
                </td>
                <td className="p-3">{job.status}</td>
                <td className="p-3">
                  {job.attempts}/{job.maxAttempts}
                </td>
                <td className="p-3 text-xs text-muted-foreground">
                  {job.nextRunAt.toLocaleString()}
                </td>
                <td className="max-w-xs p-3 text-xs text-muted-foreground">
                  {job.lastError ?? ""}
                </td>
                <td className="p-3">
                  {job.status === "failed" && (
                    <form action={retryJobAction}>
                      <input type="hidden" name="id" value={job.id} />
                      <Button type="submit" size="sm" variant="outline">
                        Retry
                      </Button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          Back to library
        </Link>
      </p>
    </main>
  );
}

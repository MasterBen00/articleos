import { refreshDueFeeds } from "@/lib/feeds/refresh";
import { processDueJobs, getQueueCounts } from "@/lib/jobs/worker";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ONE_HOUR_MS = 60 * 60 * 1000;
const JOB_BATCH = 25;

/**
 * Scheduled feed refresh (Vercel Cron — see vercel.json). Refreshes feeds not
 * fetched in the last hour, across all users. Protected by CRON_SECRET when set
 * (Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  const feeds = await refreshDueFeeds(ONE_HOUR_MS);
  const jobs = await processDueJobs(JOB_BATCH);
  const queue = await getQueueCounts();
  return Response.json({ ok: true, ...feeds, jobs, queue });
}

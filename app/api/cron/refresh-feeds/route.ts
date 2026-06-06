import { refreshDueFeeds } from "@/lib/feeds/refresh";
import { enrichPending } from "@/lib/enrich/queue";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ONE_HOUR_MS = 60 * 60 * 1000;
const ENRICH_BATCH = 10;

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
  // Catch-up: enrich any articles still pending (enriched_at IS NULL), across
  // users. No-ops when AI isn't configured.
  const enrichment = await enrichPending(null, ENRICH_BATCH);
  return Response.json({ ok: true, ...feeds, enriched: enrichment.enriched });
}

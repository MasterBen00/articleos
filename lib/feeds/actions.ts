"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { feeds } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { scheduleJobDrain } from "@/lib/jobs/schedule";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { normalizeFeedUrl } from "./parse";
import { parseOpml } from "./opml";
import { refreshFeed, refreshFeedsForUser } from "./refresh";

/** Slice 13: drain a small number of just-enqueued jobs after the response. */
function scheduleEnrichment(limit: number) {
  if (!isAIConfigured()) return;
  scheduleJobDrain(limit);
}

export type FeedActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string }
  | null;

/** Subscribe to a feed and pull its current items. */
export async function addFeedAction(
  _prev: FeedActionResult,
  formData: FormData,
): Promise<FeedActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.feeds);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  let url: string;
  try {
    url = normalizeFeedUrl(String(formData.get("url") ?? ""));
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  // Insert the subscription (skip if already subscribed).
  const [feed] = await db
    .insert(feeds)
    .values({ userId: session.user.id, url })
    .onConflictDoNothing({ target: [feeds.userId, feeds.url] })
    .returning();

  if (!feed) {
    return { ok: false, error: "You're already subscribed to that feed." };
  }

  // Initial pull — keep the subscription even if the first fetch fails.
  try {
    const { added } = await refreshFeed(feed);
    if (added > 0) scheduleEnrichment(Math.min(added, 3));
    revalidatePath("/feeds");
    revalidatePath("/");
    return {
      ok: true,
      message:
        added > 0
          ? `Subscribed — added ${added} article${added === 1 ? "" : "s"}.`
          : "Subscribed. No new articles yet.",
    };
  } catch (e) {
    revalidatePath("/feeds");
    return {
      ok: true,
      message: `Subscribed, but couldn't fetch yet: ${(e as Error).message}`,
    };
  }
}

/** Import feeds from pasted OPML; subscribes to each new xmlUrl. */
export async function importOpmlAction(
  _prev: FeedActionResult,
  formData: FormData,
): Promise<FeedActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.feeds);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const parsed = parseOpml(String(formData.get("opml") ?? ""));
  if (parsed.length === 0) {
    return { ok: false, error: "No feeds found in that OPML." };
  }

  let added = 0;
  for (const item of parsed) {
    let url: string;
    try {
      url = normalizeFeedUrl(item.url);
    } catch {
      continue;
    }
    const [feed] = await db
      .insert(feeds)
      .values({ userId: session.user.id, url, title: item.title })
      .onConflictDoNothing({ target: [feeds.userId, feeds.url] })
      .returning({ id: feeds.id });
    if (feed) added += 1;
  }

  revalidatePath("/feeds");
  return {
    ok: true,
    message: `Imported ${added} new feed${added === 1 ? "" : "s"}. Click "Refresh all" to fetch items.`,
  };
}

/** Unsubscribe (keeps already-saved articles; their feed_id becomes null). */
export async function removeFeedAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.feeds);
  } catch {
    return;
  }
  const feedId = String(formData.get("feedId") ?? "");
  if (!feedId) return;

  await db
    .delete(feeds)
    .where(and(eq(feeds.id, feedId), eq(feeds.userId, session.user.id)));
  revalidatePath("/feeds");
}

/** Toggle a feed's muted state (muted feeds keep their subscription but stop
 * importing new items). */
export async function toggleFeedMuteAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const feedId = String(formData.get("feedId") ?? "");
  if (!feedId) return;

  await db
    .update(feeds)
    .set({ isMuted: sql`not ${feeds.isMuted}` })
    .where(and(eq(feeds.id, feedId), eq(feeds.userId, session.user.id)));
  revalidatePath("/feeds");
}

/** Save a feed's keyword include/exclude save rules. */
export async function updateFeedRulesAction(
  _prev: FeedActionResult,
  formData: FormData,
): Promise<FeedActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };
  const feedId = String(formData.get("feedId") ?? "");
  if (!feedId) return { ok: false, error: "Missing feed." };

  const include = String(formData.get("include") ?? "").trim().slice(0, 500) || null;
  const exclude = String(formData.get("exclude") ?? "").trim().slice(0, 500) || null;

  await db
    .update(feeds)
    .set({ includeKeywords: include, excludeKeywords: exclude })
    .where(and(eq(feeds.id, feedId), eq(feeds.userId, session.user.id)));
  revalidatePath("/feeds");
  return { ok: true, message: "Save rules updated." };
}

/** Manually refresh all of the user's feeds. */
export async function refreshFeedsAction(
  _prev: FeedActionResult,
  _formData: FormData,
): Promise<FeedActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.feeds);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const { added, errors } = await refreshFeedsForUser(session.user.id);
  if (added > 0) scheduleEnrichment(Math.min(added, 5));
  revalidatePath("/feeds");
  revalidatePath("/");
  const note = errors > 0 ? ` (${errors} feed${errors === 1 ? "" : "s"} failed)` : "";
  return {
    ok: true,
    message: `Added ${added} new article${added === 1 ? "" : "s"}${note}.`,
  };
}

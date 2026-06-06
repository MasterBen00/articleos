"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { feeds } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { enrichPending } from "@/lib/enrich/queue";
import { normalizeFeedUrl } from "./parse";
import { parseOpml } from "./opml";
import { refreshFeed, refreshFeedsForUser } from "./refresh";

/** Ambient AI (Slice 9): enrich newly-ingested feed items after the response. */
function scheduleEnrichment(userId: string, limit: number) {
  if (!isAIConfigured()) return;
  after(async () => {
    try {
      await enrichPending(userId, limit);
    } catch {
      // best-effort; the cron catch-up retries pending items
    }
  });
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
    if (added > 0) scheduleEnrichment(session.user.id, added);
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
  const feedId = String(formData.get("feedId") ?? "");
  if (!feedId) return;

  await db
    .delete(feeds)
    .where(and(eq(feeds.id, feedId), eq(feeds.userId, session.user.id)));
  revalidatePath("/feeds");
}

/** Manually refresh all of the user's feeds. */
export async function refreshFeedsAction(
  _prev: FeedActionResult,
  _formData: FormData,
): Promise<FeedActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  const { added, errors } = await refreshFeedsForUser(session.user.id);
  if (added > 0) scheduleEnrichment(session.user.id, Math.min(added, 25));
  revalidatePath("/feeds");
  revalidatePath("/");
  const note = errors > 0 ? ` (${errors} feed${errors === 1 ? "" : "s"} failed)` : "";
  return {
    ok: true,
    message: `Added ${added} new article${added === 1 ? "" : "s"}${note}.`,
  };
}

# RSS Support

## Status

Completed (Slice 6)

## Purpose

Bring in new content from public sources. Users subscribe to RSS/Atom feeds; new
items are fetched (on demand and on a schedule) and added to the library, where
they feed the reader, reading-memory, and recommendations.

## Requirements

- Subscribe / unsubscribe to feed URLs (per user).
- Parse RSS 2.0 and Atom.
- Add new feed items as articles, deduped; idempotent refresh.
- Manual refresh and scheduled (cron) refresh.
- Unsubscribing keeps already-saved articles.

## Technical Design

- **Parser**: `rss-parser` (handles RSS 2.0 / Atom / `content:encoded` / dates).
- **`lib/feeds/parse.ts`**: `parseFeed(xml)` → normalized `{title, items[]}`;
  `feedItemToArticleValues(item, ctx)` (pure — sanitizes feed HTML, derives text /
  word count, returns insert values); `normalizeFeedUrl`.
- **`lib/feeds/fetch.ts`**: `fetchFeedXml(url)` (browser UA, 15s timeout).
- **`lib/feeds/refresh.ts`**: `refreshFeed(feed)` (fetch → parse → insert newest
  ≤20 new items with `onConflictDoNothing` on `(user_id, url)`, stamp feed),
  `refreshFeedsForUser(userId)`, `refreshDueFeeds(maxAgeMs)` (cron).
- **`lib/feeds/queries.ts`**: `listFeeds(userId)` with per-feed article counts.
- **`lib/feeds/actions.ts`**: `addFeedAction` (subscribe + initial pull),
  `removeFeedAction`, `refreshFeedsAction` — all auth-scoped.
- **UI**: `app/(app)/feeds/page.tsx` (manage subscriptions) + `add-feed-form.tsx`
  / `refresh-all-button.tsx` (client); a "Feeds" link in the app header.
- **Cron**: `app/api/cron/refresh-feeds/route.ts` (GET, `CRON_SECRET` bearer,
  refreshes feeds older than 1h) + `vercel.json` cron (hourly).

Feed items become normal `articles` (linked by `feed_id`), so they appear in the
library and recommendations automatically.

## Completed Work

- Subscriptions, RSS/Atom parsing, dedup, manual + scheduled refresh, feeds UI.
- Unit tests (`lib/feeds/parse.test.ts`): RSS + Atom parsing, sanitized mapping,
  URL validation.
- E2E (`scripts/verify-slice6.ts`): items inserted + linked; idempotent re-refresh;
  new-item pickup; per-user scoping; unsubscribe nulls `feed_id` but keeps articles.
- HTTP: cron 200 with secret / 401 without; `/feeds` renders; header link present.

## Remaining Work

- None for Slice 6.

## Database Changes

- New `feeds` table (`id`, `user_id` → users cascade, `url`, `title`,
  `last_fetched_at`, `created_at`, unique `(user_id, url)`).
- `articles`: added `feed_id` (→ feeds, `on delete set null`) and `published_at`.
- Migration `drizzle/0005_fluffy_speedball.sql`.

## API Changes

- Server Actions: `addFeedAction`, `removeFeedAction`, `refreshFeedsAction`.
- Route: `GET /api/cron/refresh-feeds` (cron).

## Files Created / Modified

- Created: `lib/feeds/{parse,fetch,refresh,queries,actions}.ts`,
  `lib/feeds/parse.test.ts`, `app/(app)/feeds/{page,add-feed-form,refresh-all-button}.tsx`,
  `app/api/cron/refresh-feeds/route.ts`, `vercel.json`, `vitest.config.ts`,
  `scripts/verify-slice6.ts`
- Modified: `lib/db/schema.ts`, `app/(app)/layout.tsx`, `eslint.config.mjs`,
  `.env.local` (CRON_SECRET)

## Known Issues

- Feed items use feed-provided content (sanitized), not full Readability
  extraction — quality varies with the feed. Manual "Add URL" still does full
  extraction.
- Hobby-plan Vercel cron frequency limits may require adjusting the schedule.

## Future Improvements

- Optional full Readability extraction of feed items (background).
- OPML import/export; feed health/error surfacing; per-feed refresh button.
- Feed embeddings auto-generated for recommendations.

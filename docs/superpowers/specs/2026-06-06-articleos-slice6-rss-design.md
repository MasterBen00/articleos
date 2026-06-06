# ArticleOS — Slice 6 Design (RSS / External Discovery)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "build slice 6 fully, don't ask")

## Goal

Bring in new content from public sources: users subscribe to RSS/Atom feeds; the
system fetches new items (on demand and on a schedule) and adds them to the
library, where they feed the reader, reading-memory, and recommendations.

## Decisions (autonomous, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| Parser | `rss-parser` | Battle-tested for RSS 2.0 / Atom / RDF, content:encoded, dates. One small dep beats hand-rolling XML edge cases |
| Item content | Use feed-provided content (sanitized); no per-item refetch | Fast, reliable, avoids site blocking. Manual "Add URL" still does full Readability extraction |
| Storage | Feed items become normal `articles` rows, linked by `feed_id` | Unifies feed content with library + recommendations automatically |
| Dedup | Existing `(user_id, url)` unique + `onConflictDoNothing` | Idempotent refresh |
| Unsubscribe | `articles.feed_id` → `on delete set null` | Removing a feed keeps already-saved articles |
| Scheduling | `vercel.json` cron → `CRON_SECRET`-protected route, plus manual refresh action | Roadmap requires scheduled fetch; manual gives instant control + local testing |

## Database changes

New `feeds` table:
- `id uuid pk`, `user_id uuid not null → users (cascade)`, `url text not null`,
  `title text`, `last_fetched_at timestamptz`, `created_at timestamptz default now()`,
  unique `(user_id, url)`.

`articles`:
- add `feed_id uuid → feeds (on delete set null)` (null for manually-added)
- add `published_at timestamptz` (feed item date)

## Architecture

```
lib/feeds/
  parse.ts        parseFeed(xml) -> { title, items[] } (rss-parser);
                  feedItemToArticleValues(item, ctx) -> insert values (pure);
                  normalizeFeedUrl(url)
  fetch.ts        fetchFeedXml(url) (UA, timeout, content-type check)
  refresh.ts      refreshFeed(feed) -> { added } (fetch+parse+insert new items, cap);
                  refreshFeedsForUser(userId), refreshDueFeeds(maxAgeMs) (cron)
  queries.ts      listFeeds(userId)
  actions.ts      addFeedAction, removeFeedAction, refreshFeedsAction (auth-scoped)

app/(app)/feeds/page.tsx          Manage feeds: add form, list, remove, refresh all
app/(app)/feeds/*-client.tsx      Client forms/buttons (useActionState)
app/(app)/layout.tsx              + "Feeds" header link
app/api/cron/refresh-feeds/route.ts   GET; CRON_SECRET bearer; refreshDueFeeds
vercel.json                       crons: hourly /api/cron/refresh-feeds
```

## Refresh flow

`refreshFeed(feed)`: `fetchFeedXml(feed.url)` → `parseFeed(xml)` → take newest N
(cap 20) items → map each via `feedItemToArticleValues` (sanitize content, derive
text/wordCount) → bulk `insert ... onConflictDoNothing` (skips already-saved
urls) → update `feed.title` + `last_fetched_at`. Returns count inserted.

`addFeedAction(url)`: validate/normalize → insert feed (dedupe per user) → run an
initial `refreshFeed`.

Cron route: if `CRON_SECRET` is set, require `Authorization: Bearer <secret>`
(Vercel Cron sends this); refresh feeds whose `last_fetched_at` is null or older
than 1h, capped per run; return a JSON summary.

## Testing

- Unit (`lib/feeds/parse.test.ts`): parse an RSS 2.0 fixture and an Atom fixture →
  normalized items (title, link, content, date); `feedItemToArticleValues`
  sanitizes content and computes wordCount; `normalizeFeedUrl`.
- E2E (`scripts/verify-slice6.ts`): mock HTTP server serving feed XML; create a
  user; `refreshFeed` inserts items as articles linked to the feed; a second
  refresh adds nothing (idempotent); per-user scoping; deleting the feed nulls
  `feed_id` but keeps the articles.
- Cron route: GET with the bearer secret → 200; wrong/missing secret → 401.
- Build/lint/typecheck; `/feeds` renders (HTTP 200, authed).

## Out of scope (Slice 6)

Full Readability extraction of feed items, OPML import/export, feed health/error
surfacing UI, websub/push, dedup across users, LangGraph enrichment (Slice 7).

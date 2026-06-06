# ArticleOS - Architecture

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| UI components | shadcn/ui |
| Server logic | Server Actions + Route Handlers |
| Database | PostgreSQL - local in dev, Neon in production |
| DB access | Drizzle ORM with `drizzle-kit` migrations |
| DB driver | `postgres` (`postgres.js`) |
| Content extraction | Mozilla Readability over jsdom |
| Auth | Auth.js v5 (Credentials + JWT) |
| AI | `lib/ai` OpenAI-compatible chat + embeddings |
| Enrichment | LangGraph workflow in `lib/enrich` |
| Production hardening | DB-backed rate limits, paginated library, durable jobs |
| Streaming | SSE route handlers for Ask and reader summaries |
| Hosting | Vercel (Fluid Compute, cron via `vercel.json`) |

All planned slices **1-23** are implemented.

## High-level structure

```text
auth.ts
types/next-auth.d.ts
app/
  layout.tsx
  loading.tsx / not-found.tsx / global-error.tsx
  (auth)/
    loading.tsx / error.tsx
    signin/page.tsx
    signup/page.tsx
    auth-form.tsx
  (app)/
    layout.tsx
    loading.tsx / error.tsx
    page.tsx                  Library: filters, search, recommendations, pagination
    read/[id]/page.tsx        Reader (reader prefs applied server-side)
    ask/page.tsx              Streaming multi-turn RAG Q&A (persisted conversations)
    browse/                   Browse by tag / category / source
    compose/page.tsx          Outline / synthesis / compare workspace
    compose/[id]/page.tsx     Saved/versioned composition editor
    highlights/page.tsx       Library-wide highlight workspace
    dashboard/page.tsx        Dashboard
    feeds/page.tsx            Feed management (mute + save rules)
    digest/page.tsx           Digest (window / scope / facet filters)
    briefing/page.tsx         Saved AI briefings
    review/page.tsx           Highlight flashcard review
    connections/page.tsx      Embedding-based knowledge connections
    jobs/page.tsx             Background job observability
    admin/page.tsx            Admin-only user management
    save/page.tsx             Quick-save / bulk
    profile/page.tsx          Identity, password, stats, workspace shortcuts
    settings/page.tsx         Account settings, reader settings, data export
    components/               App-specific client components
  api/
    auth/[...nextauth]/route.ts
    ask/stream/route.ts
    feeds/opml/route.ts
    cron/refresh-feeds/route.ts
    summary/stream/route.ts
    highlights/export/route.ts
    library/export/route.ts
  share/[token]/page.tsx      Public read-only article share
  share/compose/[token]/page.tsx Public read-only composition share
components/ui/                shadcn/ui primitives
lib/
  db/                         Drizzle client + schema
  auth/                       Credentials auth + account actions
  admin/                      Admin access, user stats, user control actions
  ingest/                     URL validation, extraction, sanitization, save
  articles/                   Library queries/actions/filters
  reading/                    Reading progress helpers
  ai/                         Provider abstraction, embeddings, summary
  enrich/                     Enrichment workflow
  recommend/                  Recommendations + related articles
  feeds/                      RSS fetch/parse/refresh/actions
  chat/                       Ask-your-reading retrieval + prompting
  digest/                     Digest prompt + action
  briefings/                  Persisted digest/briefing outputs
  dashboard/                  Dashboard queries + chart shaping
  highlights/                 Highlights queries/actions
  review/                     Highlight flashcards + spaced repetition
  connections/                Embedding connection graph helpers
  sharing/                    Public share-link helpers/actions
  jobs/                       Durable enrichment queue + observability actions
  rate-limit/                 Fixed-window throttling helpers
  streaming/                  SSE helpers for route handlers and clients
  utils.ts
drizzle/
docs/
```

## Main runtime flow

### Article ingestion

1. `addArticle` authenticates the request.
2. `saveArticleForUser` normalizes the URL, fetches/extracts content, sanitizes HTML, and inserts the article.
3. If AI is configured, the app enqueues an enrichment job and schedules a tiny best-effort drain after the response.
4. The library revalidates.

### Feed refresh

1. Feed actions or cron call `refreshFeed` / `refreshDueFeeds`.
2. New feed items become normal `articles` rows.
3. Inserted article ids enqueue enrichment jobs when AI is configured.
4. Cron also drains due jobs.

### Enrichment

1. Jobs are stored in `jobs` with status, attempts, lock, and retry metadata.
2. The worker claims due jobs, runs enrichment, and marks them completed or retry/failed.
3. Stale running jobs are rescued and retried.

### Rate limiting

1. Sensitive or expensive actions call the fixed-window limiter before doing work.
2. Signed-in flows use user-scoped actor keys.
3. Anonymous auth flows use IP/email-scoped actor keys.

### Streaming AI

1. `/api/ask/stream` retrieves contexts, streams answer tokens, and emits source metadata.
2. `/api/summary/stream` streams summary tokens, then persists the finished summary.
3. Client components consume SSE streams via `lib/streaming/client.ts`.

## Rendering notes

- DB-backed pages remain request-time (`dynamic = "force-dynamic"`).
- Server Actions re-check auth internally.
- Dynamic route `params` are awaited.
- Route groups now include loading/error boundaries for better UX.

## Database schema

Core tables:

- `users`
- `articles`
- `feeds`
- `highlights`
- `jobs`
- `rate_limits`
- `user_preferences` (Slice 15)
- `conversations`, `chat_messages` (Slice 16)
- `saved_searches` (Slice 18)

Important details:

- `articles` is per-user and unique on `(user_id, url)`; it also carries
  `rec_feedback` (Slice 17 recommendation feedback).
- `feeds` records refresh failures with `last_error`/`last_error_at` and the
  Slice 17 save rules (`is_muted`, `include_keywords`, `exclude_keywords`).
- `highlights` carries an enumerated `color` (Slice 16).
- `jobs` stores durable background work for enrichment.
- `rate_limits` stores fixed-window counters keyed by namespace + actor.
- `user_preferences` is one row per user (reader settings).
- `conversations` + `chat_messages` persist Ask history.
- `saved_searches` stores named library filter query strings.
- `collections` + `collection_articles` store manual reading lists.
- `flashcards` stores review cards generated from highlights, including due
  dates and simple spaced-repetition scheduling.
- `briefings` stores generated digest overview snapshots.
- `share_links` stores revocable public article-share tokens.
- `compose_documents` stores saved editable Compose outputs and share tokens.
- `compose_versions` stores immutable snapshots for saved Compose outputs.
- `users.role` marks DB admins; `users.disabled_at` blocks disabled accounts
  from signing in. `ADMIN_EMAILS` can bootstrap admin access without a DB update.

## What to read next

- `docs/codebase-guide.md`
- `docs/decisions.md`
- `docs/features/_index.md`

# ArticleOS — Architecture

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| UI components | shadcn/ui |
| Server logic | Server Actions + Route Handlers |
| Database | PostgreSQL — local in dev, Neon in production |
| DB access | Drizzle ORM (+ `drizzle-kit` migrations) |
| DB driver | `postgres` (postgres.js) over TCP |
| Content extraction | Mozilla Readability over jsdom |
| HTML sanitization | `sanitize-html` |
| Auth | Auth.js v5 (Credentials + JWT), bcryptjs |
| AI | `lib/ai` abstraction → OpenAI-compatible chat + embeddings (Ollama / LM Studio / hosted) |
| Recommendations | `lib/recommend` — embedding similarity + affinity + recency (cosine in TS) |
| Feeds | `lib/feeds` — RSS/Atom (`rss-parser`); manual + cron refresh |
| Enrichment | `lib/enrich` — LangGraph workflow (summarize → tag → classify → embed) |
| Hosting | Vercel (Fluid Compute, Node.js runtime; cron via `vercel.json`) |

All planned slices (1–12) are implemented.

## High-level structure

```
auth.ts                   Auth.js config -> { handlers, auth, signIn, signOut }
types/next-auth.d.ts      session.user.id / JWT.id augmentation
app/                      Next.js App Router (UI + routes)
  layout.tsx              Root layout
  (auth)/                 Public auth routes (route group; no URL segment)
    auth-form.tsx         Shared sign-in/sign-up client form
    signin/page.tsx       Sign-in page
    signup/page.tsx       Sign-up page
  (app)/                  Authenticated routes (guarded by layout)
    layout.tsx            auth() guard + header (Feeds/Digest, theme, sign out)
    page.tsx              Library: search/filter/sort + overview + recs + list
    read/[id]/page.tsx    Reader: article + controls + insights + related
    read/[id]/reading-tracker.tsx  Client: open + time/scroll tracking
    read/[id]/insights.tsx      Client: AI insights panel (run enrichment)
    read/[id]/related.tsx       Related articles (semantic)
    read/[id]/highlighter.tsx   Select-to-highlight (Slice 10)
    read/[id]/highlights-panel.tsx / reader-shortcuts.tsx   (Slice 10)
    feeds/page.tsx        Manage subscriptions (+ OPML import/export, errors)
    feeds/*-client.tsx    Add-feed / refresh-all / opml-import (client)
    digest/page.tsx       Recent unread + on-demand AI overview (Slice 9)
    settings/page.tsx     Profile / password / delete / bookmarklet (Slice 11)
    save/page.tsx         Quick-save (?url=) + bulk add (Slice 11)
    ask/page.tsx          Ask Your Reading — RAG Q&A (Slice 12)
    dashboard/page.tsx    Stats + activity + top categories/sources/tags (Slice 12)
    components/           library-controls, overview-band, article-controls,
                          theme-toggle (Slice 8), digest-overview (Slice 9)
  api/feeds/opml/route.ts  OPML export download (Slice 11)
  components/             App-specific components (forms, cards, recommendations)
  api/auth/[...nextauth]/route.ts   Auth.js GET/POST handler
  api/cron/refresh-feeds/route.ts   Scheduled feed refresh (CRON_SECRET)
components/ui/            shadcn/ui primitives (button, input, card, ...)
lib/
  db/{index.ts,schema.ts}   Drizzle client + table definitions
  auth/
    password.ts          bcrypt hash/verify
    users.ts             createUser / getUserByEmail
    validate.ts          sign-up validation (non-server module)
    actions.ts           signUpAction / signInAction
    account-actions.ts   updateName / changePassword / deleteAccount (Slice 11)
  highlights/            queries + actions (Slice 10)
  ai/
    types.ts             AIProvider interface, ChatMessage
    openai-compatible.ts Chat adapter (Ollama/LM Studio/hosted)
    embeddings.ts        Embedder + OpenAI-compatible embeddings adapter
    config.ts            getAIProvider/getEmbedder + is*Configured from env
    summarize.ts         buildSummaryMessages / summarizeArticle
    actions.ts           generateSummaryAction (auth-scoped)
  ingest/
    extract.ts           Fetch URL -> Readability -> article fields
    sanitize.ts          HTML sanitization rules
    url.ts               URL validation / normalization
    save.ts              saveArticleForUser core (Slice 11) — shared by all paths
    actions.ts           addArticle / bulkSaveArticles (auth-scoped)
  articles/
    queries.ts           list/query/stats/categories + getArticle (Slice 8)
    actions.ts           markOpened/recordReadingProgress + delete/archive/star/mark
    filters.ts           parseLibraryFilters (pure) — URL -> typed filters (Slice 8)
  reading/
    progress.ts          pure helpers: scroll %, clamping, status, time format
  recommend/
    score.ts             pure scoring: cosine, taste, affinity, recency, blend
    recommend.ts         getRecommendations(userId) — reads stored data only
    related.ts           getRelated(id, userId) — semantic neighbors (Slice 8)
    actions.ts           refreshRecommendationsAction (embedding backfill)
  digest/
    prompt.ts            buildDigestPrompt (pure)        — Slice 9
    digest.ts            getRecentForDigest(userId)
    actions.ts           generateDigestAction
  chat/                  RAG (Slice 12): prompt (pure) + retrieve + askLibraryAction
  dashboard/             activity (pure) + getDashboardData (Slice 12)
  feeds/
    parse.ts             parseFeed (rss-parser) + feedItemToArticleValues (pure)
    fetch.ts             fetchFeedXml (UA, timeout)
    refresh.ts           refreshFeed (+ error recording, full-extract fallback)
    opml.ts              buildOpml / parseOpml (Slice 11)
    queries.ts           listFeeds(userId)
    actions.ts           add/remove/refresh/importOpml feed actions (auth-scoped)
  enrich/
    tags.ts              buildTagPrompt / parseTags (pure)
    classify.ts          CATEGORIES, buildClassifyPrompt / parseCategory (pure)
    graph.ts             buildEnrichmentGraph — LangGraph StateGraph
    enrich.ts            enrichArticle(id, userId) — run graph + persist
    queue.ts             enrichPending(userId|null) — `enriched_at IS NULL` (Slice 9)
    actions.ts           enrichArticleAction (auth-scoped)
lib/utils.ts             shadcn `cn()` helper
drizzle/                 Generated SQL migrations
docs/                    Documentation (this folder)
```

> Boundaries are intentionally small and single-purpose. `lib/ingest` knows how to
> turn a URL into a clean article; `lib/db` knows how to persist it; `app/` knows
> how to display it. Each can be understood and changed independently.

## Data flow (Slice 1)

```
[Add URL form]  --url-->  addArticle() (server action)
   1. validate + normalize URL          (lib/ingest/url.ts)
   2. fetch HTML server-side
   3. Readability over jsdom            (lib/ingest/extract.ts)
   4. sanitize content HTML             (lib/ingest/sanitize.ts)
   5. insert row (Drizzle)              (lib/db)
   6. revalidatePath('/')               -> library refreshes

[Library /]  ->  queries.listArticles()  ->  render cards

[Reader /read/[id]]
   ->  queries.getArticle(id)  ->  render sanitized content_html
   ->  markOpened(id) (server action)  ->  update reading-memory columns
```

## Rendering / runtime notes (Next.js 16)

- DB-backed pages read at request time. They are marked dynamic
  (`export const dynamic = 'force-dynamic'`) so Next does not try to prerender
  them at build (when the DB may be unreachable). When Cache Components is later
  enabled, this migrates to `connection()` / `use cache` semantics.
- Server Actions run in the Node.js runtime (required: jsdom, postgres.js).
- After mutations, `revalidatePath` refreshes the affected route.
- `params` in dynamic routes is a Promise and must be awaited.

## Database schema

`users`, `articles`, `feeds`, and `highlights` tables (see `lib/db/schema.ts`).
Each article belongs to a user via `articles.user_id` (FK, cascade), unique on
`(user_id, url)`, and optionally to a `feeds` row via `articles.feed_id` (FK,
`on delete set null`). `highlights` (Slice 10) cascade from both user and article;
`feeds.last_error`/`last_error_at` (Slice 11) record refresh failures.
Reading-memory columns live on the article row (now genuinely per-user):
`is_read` (opened), `open_count`, `first/last_opened_at`, and the Slice 4
engagement signals `total_read_seconds` and `max_scroll_pct`. The article row
also holds the optional AI `summary` / `summary_model` / `summarized_at` (Slice 3)
and `embedding` (jsonb) / `embedding_model` / `embedded_at` for recommendations
(Slice 5), `tags` (jsonb) / `category` / `enriched_at` from the LangGraph
enrichment workflow (Slice 7), and `is_archived` / `is_favorite` for library
management (Slice 8). `enriched_at IS NULL` doubles as the ambient-enrichment
queue (Slice 9). No Auth.js adapter / accounts / sessions tables yet —
Credentials + JWT don't need them (added with OAuth later; see ADR-0009).

## Future architecture (planned)

- **Personalization:** uses reading memory + embeddings to rank/recommend.
- **Ingestion sources:** RSS and scheduled fetching via Cron.
- **Workflows:** LangGraph for multi-step enrichment (summarize, tag, classify).

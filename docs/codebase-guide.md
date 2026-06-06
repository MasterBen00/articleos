# ArticleOS — Codebase Guide (Repo & Folder Structure)

A map of the repository so you can find your way around fast. For the *why*
(architecture decisions, data flow), see `architecture.md` and `decisions.md`;
for *what's built*, see `roadmap.md` / `features/_index.md`.

## Mental model (3 layers)

```
app/      UI + routes (React Server/Client Components, Server Actions, route handlers)
lib/      All business logic, grouped by domain (db, ai, ingest, feeds, …)
components/ui/  shadcn/ui primitives (button, card, input)
```

Rule of thumb: **pages/components in `app/` stay thin and call into `lib/`.**
Each `lib/<domain>` folder typically has `queries.ts` (reads), `actions.ts`
(`"use server"` mutations, auth-scoped), and pure helper modules (unit-tested).

## Top level

| Path | What it is |
|------|------------|
| `app/` | Next.js App Router — every page, layout, and API route |
| `lib/` | Domain logic (see breakdown below) |
| `components/ui/` | shadcn/ui primitives only |
| `drizzle/` | Generated SQL migrations + snapshots (do not hand-edit) |
| `scripts/` | `verify-slice{N}.ts` — end-to-end checks run with `tsx` against the DB |
| `docs/` | All documentation (this file lives here) |
| `auth.ts` | Auth.js v5 config → exports `handlers`, `auth`, `signIn`, `signOut` |
| `drizzle.config.ts` | drizzle-kit config (schema path, DB url) |
| `vitest.config.ts` | Test config (maps the `@/` alias) |
| `vercel.json` | Cron schedule (`/api/cron/refresh-feeds`) |
| `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs` | Tooling |

## `app/` — UI & routes

Route groups in parentheses (`(app)`, `(auth)`) organize files **without adding a
URL segment**.

```
app/
  layout.tsx                 Root layout (fonts, no-flash theme script)
  globals.css                Tailwind v4 theme tokens + reader typography
  (auth)/                    PUBLIC pages
    signin/page.tsx, signup/page.tsx, auth-form.tsx
  (app)/                     AUTHENTICATED pages (layout.tsx guards via auth())
    layout.tsx               Auth guard + header nav (Dashboard/Ask/Feeds/Digest/Settings, theme, sign out)
    page.tsx                 Library (search/filter/sort + overview band + "For you" + list)
    read/[id]/               Reader:
      page.tsx               Server: loads article, related, highlights
      reading-tracker.tsx    Client: time-on-page + scroll + resume
      insights.tsx           Client: AI insights panel (run enrichment)
      highlighter.tsx        Client: select-to-highlight
      highlights-panel.tsx   Client: list/edit/delete highlights
      reader-shortcuts.tsx   Client: keyboard shortcuts
      related.tsx            Related articles (semantic)
    dashboard/               page.tsx + bar-list.tsx + activity-chart.tsx
    ask/                     page.tsx + ask-chat.tsx (RAG Q&A)
    feeds/                   page.tsx + add-feed-form / refresh-all-button / opml-import
    digest/                  page.tsx + digest-overview.tsx
    save/                    page.tsx + bulk-save.tsx (quick-save / bulk)
    settings/                page.tsx + settings-forms.tsx + bookmarklet.tsx
    components/              Shared (app)-only client components:
                             library-controls, overview-band, article-controls,
                             recommendations, refresh-recs-button, theme-toggle
  components/                Cross-route components: add-article-form, article-card
  api/
    auth/[...nextauth]/route.ts   Auth.js handler
    cron/refresh-feeds/route.ts   Scheduled feed refresh + enrichment catch-up
    feeds/opml/route.ts           OPML export download
```

> Naming: files ending in a clearly interactive role (`*-form`, `*-button`,
> `*-chat`, `highlighter`, `reading-tracker`) are **Client Components**
> (`"use client"`); `page.tsx`/`layout.tsx` are Server Components unless noted.

## `lib/` — domain logic

```
lib/
  db/
    schema.ts          Drizzle tables: users, articles, feeds, highlights (the data model)
    index.ts           Drizzle client (postgres.js singleton)
  auth/
    password.ts        bcrypt hash/verify          users.ts  create/lookup
    validate.ts        sign-up validation (pure)   actions.ts  signUp/signIn
    account-actions.ts change name / password / delete account
  ingest/              URL -> clean article
    url.ts (validate)  extract.ts (fetch+Readability)  sanitize.ts (sanitize-html)
    save.ts            saveArticleForUser CORE (used by form, /save, bulk; schedules enrichment)
    actions.ts         addArticle / bulkSaveArticles    errors.ts
  articles/
    queries.ts         listArticles / queryArticles / listCategories / getLibraryStats / getArticle
    actions.ts         markOpened / recordReadingProgress / delete / archive / favorite / mark read
    filters.ts         parseLibraryFilters (pure) — URL params -> typed filters
  reading/
    progress.ts        pure: scroll %, clamping, status derivation, resume target, time format
  ai/                  Provider-agnostic AI layer
    types.ts           AIProvider interface       errors.ts (AIError)
    openai-compatible.ts  chat adapter            embeddings.ts  embed adapter
    config.ts          getAIProvider / getEmbedder / is*Configured (from env)
    summarize.ts       summary prompt + truncate  json.ts  tolerant JSON extraction
    actions.ts         generateSummaryAction
  enrich/              LangGraph enrichment workflow
    graph.ts           StateGraph: summarize -> tag -> classify -> embed
    tags.ts, classify.ts  prompts + parsers (pure)
    enrich.ts          run graph + persist        queue.ts  enrichPending (the "queue")
    actions.ts         enrichArticleAction
  recommend/
    score.ts           pure: cosine, taste profile, affinity, recency, blend
    recommend.ts       getRecommendations (For you)   related.ts  getRelated (semantic)
    actions.ts         refreshRecommendationsAction (embedding backfill)
  feeds/               RSS/Atom
    fetch.ts, parse.ts (rss-parser), refresh.ts, opml.ts, queries.ts, actions.ts
  chat/                RAG ("Ask your reading")
    retrieve.ts (embed or keyword), prompt.ts (pure), actions.ts (askLibraryAction)
  digest/
    prompt.ts (pure), digest.ts (recent unread), actions.ts
  dashboard/
    activity.ts (pure, gap-fill), queries.ts (getDashboardData)
  highlights/
    queries.ts (listHighlights), actions.ts (add/update-note/delete)
  utils.ts             shadcn `cn()` helper
```

## The data model (`lib/db/schema.ts`)

- **users** — accounts (email, name, password_hash).
- **articles** — the heart of the app; owned by a user (`user_id`). Holds the
  cleaned content, reading-memory (`is_read`, `open_count`, `total_read_seconds`,
  `max_scroll_pct`), AI fields (`summary`, `tags`, `category`, `embedding`,
  `enriched_at`), library flags (`is_archived`, `is_favorite`), and optional
  `feed_id` / `published_at`. Unique on `(user_id, url)`.
- **feeds** — RSS/Atom subscriptions per user (`last_fetched_at`, `last_error`).
- **highlights** — saved passages + notes (cascade from user & article).

## Conventions worth knowing

- **Auth is checked inside every Server Action** (not just the layout) — Next 16
  proxy can skip actions. Look for `const session = await auth()` at the top.
- **Everything is user-scoped:** queries/actions filter by `user_id`; ownership is
  re-checked on writes.
- **Pure logic is separated and unit-tested** (e.g. `score.ts`, `filters.ts`,
  `progress.ts`, `*/prompt.ts`); files with `.test.ts` run under Vitest. DB/AI
  flows are covered by `scripts/verify-slice{N}.ts` (run against a real DB, with
  mock AI servers where needed).
- **AI degrades gracefully:** `getAIProvider()/getEmbedder()` return `null` when
  unconfigured; features fall back (e.g. recommendations → affinity+recency, chat
  → keyword search).
- **Migrations:** edit `lib/db/schema.ts`, then `pnpm db:generate` (writes to
  `drizzle/`), then `pnpm db:migrate`. Never hand-edit generated SQL/snapshots.

## Where to start reading, by task

| You want to… | Start at |
|--------------|----------|
| Understand the data | `lib/db/schema.ts` |
| Add a page | `app/(app)/<name>/page.tsx` + a `lib/<domain>` module |
| Change ingestion | `lib/ingest/save.ts` → `extract.ts` / `sanitize.ts` |
| Change AI behavior | `lib/ai/` (provider) and the feature's `lib/<domain>/prompt.ts` |
| Add a DB field | `lib/db/schema.ts` → `pnpm db:generate && db:migrate` |
| Trace auth | `auth.ts` → `app/(app)/layout.tsx` → each action's `auth()` |
```

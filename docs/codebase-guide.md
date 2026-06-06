# ArticleOS - Codebase Guide

This is the fast repo map for contributors and new AI sessions.

## Start here

If you need the whole picture quickly, read in this order:

1. `AGENTS.md`
2. `docs/overview.md`
3. `docs/architecture.md`
4. this file
5. `docs/features/_index.md`

Current product status:

- Slices 1-18 are implemented.
- Slice 13 added production hardening; Slice 14 added streaming/multi-turn ask,
  streaming summaries, inline highlights, and library keyboard navigation.
- Slice 15 added reader settings (`lib/reader`) and browse pages (`/browse`).
- Slice 16 added persistent Ask history (`lib/chat/conversations`) and the
  highlight workspace (`/highlights`, `lib/highlights/colors|export`).
- Slice 17 added digest filters, recommendation feedback, and feed
  quality-of-life (mute + keyword save rules).
- Slice 18 added search ranking/snippets/saved searches, the `/compose`
  workspace (`lib/compose`), and library export (`lib/articles/export`).
- Slice 19 widened capture (`lib/ingest`: `import-parsers`, `documents` +
  `document-format`, `email`, `youtube`; `saveExtractedArticle`), added the
  `/api/ingest/email` webhook and a browser extension under `extension/`.
- Slice 20 enriched reading: listen mode (`lib/reader/speech` + `listen-button`),
  reader fonts + sepia theme (extended reader prefs), manual tags + per-article
  notes (`lib/articles/metadata-actions`, `articles.note`), and focus mode +
  selection Define/Translate (`lib/reader/lookup`).
- Backlog items 1-10, Capture (13-17), and Reading experience (18-21) have
  shipped; remaining work is deferred OAuth/email and deployment, in
  `docs/backlog.md`.

## Mental model

```text
app/           routes, layouts, route handlers, thin UI orchestration
lib/           business logic by domain
components/ui/ shadcn/ui primitives only
docs/          product, architecture, feature, and slice documentation
```

Rule of thumb: keep `app/` thin and call into `lib/`.

## Top level

| Path | What it is |
|------|------------|
| `app/` | Next.js App Router pages, layouts, route handlers |
| `lib/` | Business logic by domain |
| `components/ui/` | Reusable UI primitives |
| `drizzle/` | Generated SQL migrations and snapshots |
| `scripts/` | Slice verification scripts |
| `extension/` | Browser extension (MV3 one-click save) — Slice 19 |
| `docs/` | Product, architecture, feature, and slice docs |
| `auth.ts` | Auth.js configuration |
| `drizzle.config.ts` | Drizzle config |
| `vitest.config.ts` / `vitest.setup.ts` | Test configuration |
| `next.config.ts`, `tsconfig.json`, `eslint.config.mjs` | Tooling |

## `app/`

- `app/layout.tsx`
  - root layout, global metadata, theme bootstrap
- `app/loading.tsx`, `app/not-found.tsx`, `app/global-error.tsx`
  - global route boundaries
- `app/(auth)/`
  - public auth pages plus loading/error boundaries
- `app/(app)/`
  - authenticated app routes plus loading/error boundaries
  - `page.tsx`: library homepage with filters, recommendations, pagination
  - `read/[id]/page.tsx`: reader, insights, highlights, related articles,
    listen mode, focus mode, manual tags + notes (reader prefs applied server-side)
  - `ask/page.tsx`: streaming multi-turn RAG UI
  - `dashboard/page.tsx`: reading dashboard
  - `feeds/page.tsx`: RSS management
  - `digest/page.tsx`: digest
  - `save/page.tsx`: quick-save and bulk save
  - `settings/page.tsx`: account settings
  - `components/`: app-specific client components
- `app/api/`
  - auth handler
  - `ask/stream/route.ts`: streaming ask SSE endpoint
  - `summary/stream/route.ts`: streaming summary SSE endpoint
  - `feeds/opml/route.ts`: OPML export
  - `cron/refresh-feeds/route.ts`: feed refresh + job draining

## `lib/`

- `db/`
  - `schema.ts`: tables including `users`, `articles`, `feeds`, `highlights`,
    `jobs`, and `rate_limits`
  - `index.ts`: postgres.js singleton + Drizzle client
- `auth/`
  - sign-in, sign-up, account actions
- `ingest/`
  - URL validation, extraction, sanitization, save flow (`saveArticleForUser`)
  - capture (Slice 19): `saveExtractedArticle` for content-bearing sources;
    `import-parsers` (Pocket/CSV), `documents`/`document-format` (PDF/EPUB),
    `email` (save-by-email), `youtube` (transcripts)
- `articles/`
  - library queries, pagination, filters, actions
- `reading/`
  - reading-progress helper logic
- `ai/`
  - provider abstraction, chat completions, embeddings, summaries
- `enrich/`
  - LangGraph enrichment workflow
- `recommend/`
  - recommendations and related-article scoring
- `feeds/`
  - RSS parsing, refresh, feed actions, OPML helpers
- `chat/`
  - ask-your-reading retrieval and prompt construction
- `digest/`
  - digest prompt + generation action
- `dashboard/`
  - dashboard queries and chart shaping
- `highlights/`
  - highlight CRUD and inline reapplication helpers
- `jobs/`
  - durable enrichment queue, scheduler, and worker
- `rate-limit/`
  - fixed-window limiter, actor helpers, policies
- `streaming/`
  - SSE framing and client-side stream reading
- `reader/`
  - reader preferences (enumerated types incl. font family + theme, CSS-var
    mapping, store, action); `speech` (TTS chunking); `lookup` (Define/Translate
    URLs)
- `compose/`
  - outline / synthesis / compare prompt builders and the compose action

## High-leverage flows

### Save an article

1. UI submits through ingest actions/forms.
2. `lib/ingest/save.ts` normalizes, extracts, sanitizes, inserts.
3. Enrichment jobs are queued if AI is configured.
4. Library and reader surfaces revalidate.

### Read an article

1. `app/(app)/read/[id]/page.tsx` loads the owned article, related articles,
   saved highlights, and the user's reader preferences (applied server-side).
2. `reading-tracker.tsx` updates reading-memory signals.
3. `insights.tsx` exposes streaming summaries and full enrich/re-analyze flows.
4. `highlighter.tsx` lets users add highlights (with colors) and re-renders
   saved ones inline; its selection popup also offers Define / Translate.
5. `listen-button.tsx` reads the article aloud (TTS); `focus-toggle.tsx` toggles
   distraction-free mode; `tag-editor.tsx` / `article-notes.tsx` edit the user's
   tags and note.

### Ask over the library

1. `ask-chat.tsx` sends question + local session history to `/api/ask/stream`.
2. `lib/chat/retrieve.ts` fetches relevant context from the user's library.
3. `lib/chat/prompt.ts` builds a source-grounded prompt with history.
4. Tokens stream back over SSE and sources are rendered live.

### Feed refresh and background AI

1. Feed actions or cron call refresh helpers in `lib/feeds`.
2. New articles are inserted through the shared ingest path.
3. Enrichment jobs are stored in `jobs`.
4. Cron and best-effort drains run the job worker.

## Data model

- `users`
- `articles`
- `feeds`
- `highlights`
- `jobs`
- `rate_limits`

## Conventions worth knowing

- Auth is checked inside every Server Action and route handler, not just layouts.
- Queries and mutations are always user-scoped.
- External HTML must be sanitized before storing or rendering.
- Pure logic lives in helper modules and is unit-tested.
- Client interaction coverage now includes auth, library controls, streaming ask,
  and keyboard navigation tests.
- Use route handlers plus Web Streams for token streaming.
- Edit `lib/db/schema.ts`, then run `pnpm db:generate` and `pnpm db:migrate`.

## Where to start, by task

| You want to... | Start at |
|----------------|----------|
| Understand the product quickly | `docs/overview.md` + `docs/user-guide.md` |
| Understand the runtime architecture | `docs/architecture.md` |
| Change ingestion | `lib/ingest/save.ts` |
| Change AI behavior | `lib/ai/`, `lib/chat/`, `lib/enrich/`, `lib/streaming/` |
| Change feed behavior | `lib/feeds/` |
| Change background jobs | `lib/jobs/` |
| Change throttling | `lib/rate-limit/` |
| Change the reader | `app/(app)/read/[id]/` + `lib/highlights/` + `lib/reading/` |
| Add a route | `app/(app)/<route>/page.tsx` plus a `lib/<domain>` module |

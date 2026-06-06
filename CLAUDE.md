@AGENTS.md

# ArticleOS

An "AI Information Operating System": collects information from public sources,
organizes it intelligently, remembers reading behavior, and creates personalized
reading experiences.

## Core constraints

- Build from scratch; deploy on Vercel; zero budget initially.
- Local AI models first (Ollama / LM Studio) behind a provider abstraction layer.
- MVP first. Avoid overengineering and premature optimization.
- Prioritize maintainability and documentation.

## Tech stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind v4, shadcn/ui
- **Backend:** Next.js Server Actions + API Routes
- **Database:** PostgreSQL — local Postgres in dev, Neon in production
- **DB access:** Drizzle ORM (+ `drizzle-kit` migrations), `postgres.js` driver
- **Auth:** Auth.js v5 (Credentials + JWT), bcryptjs — implemented (Slice 2)
- **AI:** `lib/ai` abstraction → OpenAI-compatible chat + embeddings (Ollama /
  LM Studio / hosted), env-configured — implemented (Slice 3/5)
- **Workflow:** LangGraph (`@langchain/langgraph`) enrichment pipeline in
  `lib/enrich` — implemented (Slice 7)
- **RAG / search:** `lib/chat` (embedding retrieval + keyword fallback) for
  "Ask your reading" — implemented (Slice 12)
- **Content extraction:** Mozilla Readability over jsdom, sanitized before storage

## Build plan (decomposed sub-projects)

The product is built as independent slices, each with its own
design → plan → implementation cycle.

- **Slice 1 — Collect → Read → Remember (done):** URL → extract clean article
  (Readability/jsdom) → store in Postgres (Drizzle) → read in a clean reader UI →
  record reading state.
- **Slice 2 — Authentication (done):** Auth.js email/password accounts; data is
  per-user (`articles.user_id`); app routes guarded; queries/actions scoped.
- **Slice 3 — AI abstraction + summary (done):** `lib/ai` provider-agnostic layer
  (OpenAI-compatible; Ollama/LM Studio/hosted); on-demand persisted article
  summary in the reader; graceful when AI unconfigured.
- **Slice 4 — Reading-behavior memory (done):** per-user active time-on-page +
  max scroll depth (`articles.total_read_seconds`, `max_scroll_pct`); reader
  client tracker; derived Unread/Reading/Read status in the library.
- **Slice 5 — Recommendations (done):** `lib/recommend` ranks the user's library
  by embedding similarity (taste profile) + source affinity + recency; "For you"
  section; on-demand embedding backfill (`AI_EMBED_MODEL`); heuristic fallback.
- **Slice 6 — RSS (done):** `lib/feeds` (rss-parser); subscribe at `/feeds`; new
  items become articles (deduped, `feed_id`); manual refresh + `CRON_SECRET`
  cron route (`vercel.json`, hourly).
- **Slice 7 — LangGraph enrichment (done):** `lib/enrich` StateGraph
  (summarize → tag → classify → embed); "Analyze with AI" in the reader;
  `articles.tags`/`category`/`enriched_at`.
- **Slice 8 — Library Power Tools (done):** delete/archive/star + mark read/unread
  (`articles.is_archived`/`is_favorite`); URL-driven search/filter/sort
  (`lib/articles/filters.ts`, `queryArticles`); semantic Related
  (`lib/recommend/related.ts`); overview band; dark-mode toggle.
- **Slice 9 — Ambient AI (done):** auto-enrich on ingestion via `after()` +
  `lib/enrich/queue.ts` (queue = `enriched_at IS NULL`) + cron catch-up;
  on-demand `/digest` (`lib/digest`).
- **Slice 10 — Reading Studio (done):** highlights & notes (`highlights` table,
  `lib/highlights`); resume scroll (reuses `max_scroll_pct`); reader keyboard
  shortcuts; `/` focuses library search.
- **Slice 11 — Account & Discovery (done; OAuth deferred):** `/settings`
  (name/password/delete via `lib/auth/account-actions.ts`); quick-save
  (`saveArticleForUser` core, `/save`, bookmarklet, bulk); feeds OPML
  import/export (`lib/feeds/opml.ts`), `feeds.last_error`, content-less full extract.
- **Slice 12 — Ask Your Reading + Dashboard (done):** `/ask` RAG Q&A with
  citations (`lib/chat`: embedding retrieval + keyword fallback); `/dashboard`
  (`lib/dashboard`) stats + 14-day activity + top categories/sources/tags.

**Slices 1–12 (+ dashboard) are complete.** Remaining ideas (OAuth, durable job
queue, multi-turn chat, richer charts) are in `docs/backlog.md`; per-feature
details in `docs/features/`.

## Current state

**Slices 1–12 are complete and verified** (112 tests, lint/typecheck clean,
production build green; one `scripts/verify-slice{N}.ts` per slice). Users sign up
/ sign in (Auth.js, email + password); each user has a private library. Save a URL
→ it's extracted (Readability/jsdom), sanitized, stored in Postgres (Drizzle); the
library lists the user's saved articles; the reader renders them and records
per-user reading state. App routes are guarded; queries/actions are scoped to the
session user.

AI features are on when `AI_MODEL` is set in `.env.local` (a local Ollama with
`gemma4:latest` is wired up); they degrade gracefully otherwise. In the reader,
"Generate AI summary" produces and persists a summary.

Local dev DB runs via Docker (`docker start articleos-pg`); set `DATABASE_URL`,
`AUTH_SECRET`, and optionally `AI_MODEL` in `.env.local` (see `docs/setup.md`).
Recommendations: the library shows a "For you" section; click **Refresh
recommendations** to embed articles (needs `AI_EMBED_MODEL`, e.g.
`ollama pull nomic-embed-text`); otherwise a source-affinity + recency fallback runs.

Feeds: subscribe at `/feeds`; new items flow into the library. Scheduled refresh
is `/api/cron/refresh-feeds` (needs `CRON_SECRET`); a manual "Refresh all" button
also exists.

Enrichment: open an article and click **Analyze with AI** to run the LangGraph
workflow (summary + tags + category + embedding); results show in the reader and
on library cards. Needs `AI_MODEL` (and `AI_EMBED_MODEL` for the embed step).

Library: search/filter/sort + Favorites/Archive views; per-article star/archive/
delete; dark-mode toggle; an overview stats band; "Related articles" in the reader.
Ambient AI: saved/feed articles auto-enrich in the background (when AI configured);
`/digest` shows recent unread with an on-demand AI overview.

Reading Studio: select text in the reader to highlight (+ notes); it resumes at
your furthest scroll; reader shortcuts (u/Esc/s/e), `/` focuses search.
Account & Discovery: `/settings` (name/password/delete account), `/save` +
bookmarklet + bulk paste, feeds OPML import/export + error display.

Ask Your Reading: `/ask` answers questions grounded in your library with
citations (needs `AI_MODEL`; better with `AI_EMBED_MODEL`). Dashboard: `/dashboard`
visualizes stats, 14-day activity, and top categories/sources/tags.

Useful commands: `pnpm dev`, `pnpm test`, and per-slice verifiers
`pnpm exec tsx --env-file=.env.local scripts/verify-slice{2,3,4,5,6,7,8,9,10,11,12}.ts`.

Slices 1–12 are complete. See `docs/roadmap.md`, `docs/backlog.md`, `docs/features/`.
Remaining proposed work (OAuth, durable job queue, multi-turn chat, richer charts,
Vercel/Neon deploy) is in `docs/backlog.md`.

## Key conventions

- **Docs-first (MANDATORY):** before writing feature code, create/update the docs
  in `docs/` and the relevant `docs/features/<feature>.md` file, then implement,
  then update docs again. See `AGENTS.md` for the required structure and the
  per-feature file template. If docs are outdated, STOP and fix docs first.
- **Next.js 16 is not the version in your training data.** Read the bundled docs
  in `node_modules/next/dist/docs/` before writing Next.js code.
- Keep components small and single-purpose; avoid unnecessary abstractions.
- Extracted/external HTML is untrusted — always sanitize before storing/rendering.

## Where to look

- Project docs: `docs/` (overview, architecture, roadmap, setup, decisions, features)
- Codebase/folder-structure guide: `docs/codebase-guide.md`
- Non-technical user guide: `docs/user-guide.md`
- Feature backlog (future work): `docs/backlog.md`
- Design specs (one per slice, 1–12): `docs/superpowers/specs/`

# ArticleOS - Architecture Decisions

A running log of significant decisions and their rationale. Newest first.

---

## ADR-0041: Reading experience reuses the server-applied reader-prefs mechanism

**Decision (Slice 20):** Listen mode uses the browser `speechSynthesis` API
(zero infra); typography/theme extend the Slice 15 reader preferences
(`fontFamily`, `theme`) applied server-side via CSS variables + a class; manual
tags reuse `articles.tags` and a freeform note adds `articles.note`; focus mode
toggles `documentElement.dataset.readerFocus` (CSS hides `[data-app-chrome]` /
`[data-reader-chrome]`); selection Define/Translate open external services from
the existing highlight popup.
**Why:** Each item lands with minimal new surface — no audio infra, no new
preference mechanism, no translation backend — and stays local-first/zero-budget.
**Trade-off:** TTS uses browser voices only; serif is a system stack (no
webfont); re-running AI analysis overwrites manual tags; define/translate are
external links rather than in-app.

## ADR-0040: All capture paths funnel through one ingestion core

**Decision (Slice 19):** Widen intake (service imports, PDF/EPUB upload,
save-by-email, YouTube transcripts) by routing everything through the existing
ingestion core. URL-bearing sources reuse `saveArticleForUser`; content-bearing
sources use a new sibling `saveExtractedArticle` that inserts pre-extracted,
sanitized content and enqueues enrichment identically. Pure parsers
(import, email, YouTube id/transcript, document text) are unit-tested; the
browser extension stays backend-free by reusing the session-authed `/save`
page. The best-effort `after()` drain is now guarded so it can never fail a save
outside a request scope.
**Why:** One funnel means highlights, summaries, recommendations, and Ask work
on every new source for free, with minimal new surface.
**Trade-off:** Save-by-email needs an external inbound-email provider (config
only) and YouTube transcript auto-fetch is unreliable server-side (YouTube
withholds caption tracks without a token), so a pasted-transcript fallback is
provided. Podcast audio transcription is deferred (needs a Whisper-class model).

## ADR-0039: Knowledge tools reuse Postgres FTS, the AI seam, and the export pattern

**Decision (Slice 18):** Library search keeps `ilike` matching but ranks by
`ts_rank` and shows `ts_headline` snippets when querying; saved searches store the
filter query string in `saved_searches`. `/compose` builds outline/synthesis/
compare prompts (pure) over selected articles via the existing `lib/ai` provider.
Library export uses pure Markdown/CSV formatters behind a download route, mirroring
the Slice 16 highlights exporter.
**Why:** Each backlog item lands with minimal new infrastructure — no search
engine, no vector index in the list, no new AI transport, one tiny table.
**Trade-off:** FTS ranking is un-indexed (fine at personal scale); composed
output isn't persisted; export is file-based (no third-party integrations).

## ADR-0038: Curation is feedback-driven via small, explainable signals

**Decision (Slice 17):** Digest filters are URL-driven and pure-parsed;
recommendation feedback is one nullable `articles.recFeedback` column
(more/less/hidden) that the recommender uses to exclude or boost candidates; feed
save rules live on the feed (`isMuted`, `includeKeywords`, `excludeKeywords`) and
are applied at refresh by a pure title-keyword matcher. A new `feed` library
filter gives a feed-centric view.
**Why:** These deliver the backlog's curation asks with transparent, testable
logic and minimal schema — no ML ranking, no separate events tables.
**Trade-off:** Feedback is a coarse boost/exclude and rules match titles only;
both are easy to reason about and sufficient at personal scale.

## ADR-0037: Ask conversations are now persisted (supersedes ADR-0031/0034 for ask)

**Decision (Slice 16):** Persist "Ask your reading" conversations in
`conversations` + `chat_messages`. The streaming route creates the conversation
on the first turn, stores the user message, streams the answer, and stores the
assistant message + cited sources on completion. Multi-turn history is rebuilt
from stored messages keyed by `conversationId` (the server no longer trusts
client-sent history). Highlights gain an enumerated `color`; a `/highlights`
workspace and Markdown/CSV export round out the slice.
**Why:** Session-local chat (ADR-0034) lost work on refresh; persistence is the
top research-workspace ask in the backlog and reuses the existing streaming
surface with two small tables.
**Trade-off:** Slightly more work in the stream route (DB writes mid-request);
acceptable and keeps the client simple. Conversation search/folders are deferred.

## ADR-0036: Reader preferences persist in DB and apply server-side

**Decision (Slice 15):** Store per-user reader preferences (font size, line
height, column width) in a dedicated `user_preferences` table and apply them
server-side in the reader as inline CSS variables + a `max-width`. Browse pages
are thin server components over new facet-count queries that link into the
existing Slice 8 library filters (a new `source` filter was added).
**Why:** The reader is already `force-dynamic`/server-rendered, so applying
prefs server-side avoids the localStorage no-flash dance the global theme toggle
needs and gives cross-device consistency. Reusing the library filters means
browse pages need no new filtering engine.
**Trade-off:** Preferences are enumerated, not free-form pixels; acceptable for
an MVP and keeps validation + the CSS mapping simple and testable.

## ADR-0035: Use SSE route handlers for streaming ask and summary UX

**Decision (Slice 14):** Implement streaming AI over App Router route handlers
(`POST /api/ask/stream`, `POST /api/summary/stream`) with SSE helpers in
`lib/streaming`, rather than trying to stream from Server Actions.
**Why:** It matches Next.js 16's strengths, keeps streaming transport explicit,
and works with the existing provider abstraction.
**Trade-off:** More client-side stream orchestration than a simple action-based
mutation flow.

## ADR-0034: Conversation memory stays session-local and highlights stay quote-based

**Decision (Slice 14):** Keep ask history in client state only, and re-apply
inline highlights by matching saved quotes back into sanitized article HTML.
**Why:** Both choices deliver the feature value without adding risky schema
changes or brittle DOM-range persistence.
**Trade-off:** Ask history is not persisted across sessions, and inline highlight
placement is best-effort when the same quote appears multiple times.

## ADR-0033: Durable enrichment uses a DB jobs table and fixed-window DB rate limits

**Decision (Slice 13):** Add `jobs` and `rate_limits` tables instead of using an
external queue or external limiter.
**Why:** It keeps local development and Vercel deployment simple, works at the
project's scale, and fits the zero-budget constraint.
**Trade-off:** This is not the highest-scale design, but it is durable and easy
to reason about for the current app.

---

## ADR-0032: Dashboard with CSS bars (no chart library)

**Decision (Slice 12):** Render the dashboard with CSS-only bar/column charts;
aggregates via `db.execute(sql\`…\`)` (incl. `jsonb_array_elements_text` for tags).
**Why:** Zero new dependency, reliable SSR, sufficient for a personal dashboard.
**Trade-off:** No axes/tooltips/interactivity; swap in a chart lib later if needed.

## ADR-0031: RAG is single-turn, retrieval-only, not persisted

**Decision (Slice 12):** "Ask your reading" retrieves top-K saved articles
(embedding cosine, keyword fallback) and answers via `provider.complete` with
citations; Q&A history lives in client state, not the DB.
**Why:** Delivers the core RAG value reusing existing embeddings + AI layer with
no new schema. Keyword fallback keeps it working without an embed model.
**Trade-off:** No conversational memory/persistence; a future enhancement.

---

## ADR-0030: One ingestion core (`saveArticleForUser`)

**Decision (Slice 11):** Extract the ingest pipeline into `lib/ingest/save.ts`
used by the add form, quick-save (`/save?url=`), and bulk import.
**Why:** One code path (normalize → extract → sanitize → insert → `after()`
enrich) avoids drift across the three entry points.
**Trade-off:** None significant.

## ADR-0029: OAuth deferred again in Slice 11

**Decision:** Ship settings as change-name / change-password / delete-account;
do **not** add OAuth.
**Why:** OAuth requires provider client IDs/secrets that can't be provisioned
unattended. Consistent with ADR-0009; Credentials remains the seam.
**Trade-off:** No social login yet; documented as the top backlog item.

## ADR-0028: Panel-based highlights (no inline marks)

**Decision (Slice 10):** Store the selected `quote` (+ optional note) and show
highlights in a panel; don't re-render inline highlight marks in the article.
**Why:** Re-applying DOM ranges over sanitized HTML (duplicate text, element
boundaries) is fragile; the panel is robust and still captures the value. Resume
reuses `max_scroll_pct` rather than adding a precise-offset column.
**Trade-off:** No in-text highlighting; a future enhancement.

---

## ADR-0027: On-demand digest (no email/scheduling)

**Decision (Slice 9):** The digest is a `/digest` page listing recent unread items
with an on-demand "Generate AI overview" button; it is not emailed or persisted.
**Why:** No SMTP/budget; bounded AI cost (one call on click); immediately useful.
**Trade-off:** No push delivery; a scheduled/emailed digest is future work.

## ADR-0026: Ambient enrichment via `after()` + cron catch-up; queue = `enriched_at IS NULL`

**Decision (Slice 9):** Auto-enrich new articles by scheduling `enrichArticle`
with `after()` (non-blocking), treat `enriched_at IS NULL` as the pending queue,
and have the feeds cron run `enrichPending` to catch up. `enrichArticle` only
stamps `enriched_at` when output was produced (self-healing).
**Why:** No new job-table/worker infra; non-blocking ingestion; resilient to
dropped `after()` callbacks and transient model outages.
**Trade-off:** Not a durable, retried-with-backoff queue; fine at personal scale.
A real queue is backlog #13.

## ADR-0025: URL-driven library filters; homegrown dark mode

**Decision (Slice 8):** Library search/filter/sort/view live in URL searchParams,
parsed by a pure `parseLibraryFilters` and applied server-side in `queryArticles`.
Dark mode is a homegrown `.dark`/`.light` class toggle (localStorage + inline
no-flash script), not a library.
**Why:** SSR-friendly, shareable/bookmarkable state, no client store; the existing
`globals.css` already supports the class strategy, so a dep (next-themes) was
unnecessary. Native `<select>` avoided more fragile shadcn/base-ui components.
**Trade-off:** Manual theme code; filter changes are full navigations (acceptable).

---

## ADR-0024: Structured outputs via prompt + tolerant JSON parse (no LLM SDK)

**Decision (Slice 7):** For tags/category, prompt the model for JSON/a word and
parse with `extractJson` + validators (`parseTags`, `parseCategory`), rather than
adding a schema-constrained generation SDK.
**Why:** Keeps the `lib/ai` `complete()` abstraction as the only model surface;
tolerant of messy local-model output; zero extra deps.
**Trade-off:** Less guaranteed than constrained decoding; mitigated by fallbacks
(CSV tags, default "Other" category) and `temperature: 0`.

## ADR-0023: LangGraph orchestrates; lib/ai binds the model

**Decision (Slice 7):** Use `@langchain/langgraph` `StateGraph` purely for
orchestration (summarize → tag → classify → embed); each node calls our existing
`lib/ai` provider/embedder.
**Why:** Satisfies the declared stack and gives a declarative, extensible workflow
while preserving local-first / provider-agnostic model access (no LangChain LLM
wrappers). Nodes are best-effort and idempotent, so the graph degrades gracefully
and re-runs cheaply.
**Trade-off:** Adds `@langchain/langgraph` + `@langchain/core` deps; justified by
the roadmap and future multi-step needs.

---

## ADR-0022: Cron via vercel.json + secret-protected route

**Decision (Slice 6):** Schedule feed refresh with a `vercel.json` cron entry
hitting `/api/cron/refresh-feeds`, guarded by a `CRON_SECRET` bearer; also expose
a manual refresh action.
**Why:** `vercel.json` crons are zero-dependency and universally supported;
`CRON_SECRET` is the standard Vercel pattern. Manual refresh gives instant control
and local testability.
**Trade-off:** Not using `vercel.ts` (would add `@vercel/config`); Hobby-plan cron
frequency limits may require adjusting the schedule.

## ADR-0021: Feed items use feed-provided content (no per-item refetch)

**Decision:** On refresh, store the feed's own content (sanitized) as the article,
rather than fetching each link and running Readability.
**Why:** Fast and reliable; avoids N site fetches per refresh and site blocking.
Many feeds include full content. Manual "Add URL" still does full extraction.
**Trade-off:** Lower-quality body for feeds that only provide summaries; full
extraction of feed items is a future improvement.

## ADR-0020: Feed items are normal articles (linked by feed_id)

**Decision (Slice 6):** RSS items are inserted into the existing `articles` table
with a nullable `feed_id` (FK `on delete set null`), not a separate items table.
**Why:** Unifies feed content with the library, reader, reading-memory, and
recommendations for free. Unsubscribing keeps already-saved articles (feed_id
becomes null).
**Trade-off:** No separate "feed inbox" vs "saved" distinction (acceptable for the
MVP; a status/filter can be added later).

---

## ADR-0019: Recommend from the user's own library (not external discovery)

**Decision (Slice 5):** Rank the user's saved-but-unfinished articles; don't pull
in external/new content.
**Why:** Self-contained and immediately useful with existing data. External
discovery needs feeds — that's Slice 6 (RSS), which can feed candidates into the
same ranker later.
**Trade-off:** No "new to you" discovery yet.

## ADR-0018: Store embeddings as jsonb; cosine in TS (no pgvector)

**Decision:** Persist `articles.embedding` as a `jsonb` number array and compute
cosine similarity in application code.
**Why:** Zero infra change — the local Docker Postgres and Neon both work as-is
(pgvector would need a different image/extension). Fine for a personal library's
scale.
**Trade-off:** Not suitable for very large corpora; would switch to pgvector + ANN
if scale demands it.

## ADR-0017: Recommendations from stored data; embeddings backfilled on demand

**Decision:** `getRecommendations` reads only stored embeddings/signals (no AI in
the render path). A separate `refreshRecommendationsAction` backfills embeddings
on demand (capped per call). A heuristic (source affinity + recency) runs when
embeddings are absent.
**Why:** Keeps the library page fast and resilient; consistent with on-demand AI
(ADR-0014); always works without AI.
**Trade-off:** New articles aren't reflected in similarity until the user clicks
"Refresh recommendations" (or a future background job runs).

---

## ADR-0016: Engagement signals as aggregate columns (no event log)

**Decision (Slice 4):** Store `total_read_seconds` and `max_scroll_pct` as
aggregate columns on the per-user `articles` row; do not add a raw reading-events
table.
**Why:** Personalization (Slice 5) consumes aggregates, not raw events. Columns
match the existing per-user model and keep writes a single UPDATE.
**Trade-off:** No event-level history/analytics. Add an events table later if a
real consumer appears.

## ADR-0015: Client-captured reading progress, server-clamped

**Decision:** A reader client component counts active seconds (visibility +
focus) and tracks max scroll, flushing deltas to a server action that **clamps**
inputs (seconds ≤ 120/flush, scroll 0–100) and accumulates.
**Why:** Accurate "active" reading time needs client signals; deltas survive
multi-session reading; clamping defends against a malicious client inflating
stats. "Read" is derived at scroll ≥ 85% rather than trusting a single flag.
**Trade-off:** A hard tab kill may drop the last partial flush (best-effort).

---

## ADR-0014: On-demand, persisted summaries (not at ingestion)

**Decision (Slice 3):** Generate the article summary when the user clicks a button
in the reader, and persist it; don't summarize during ingestion.
**Why:** Local models can be slow or offline. Summarizing in `addArticle` would
slow saving and couple ingestion to AI availability. On-demand + persisted keeps
saving fast, never blocks reading, and caches the result.
**Trade-off:** No summary until requested. A background auto-summary can be added
when a job queue exists.

## ADR-0013: One OpenAI-compatible adapter for all providers

**Decision:** Implement a single `OpenAICompatibleProvider` instead of separate
Ollama / LM Studio adapters.
**Why:** Ollama (`/v1`), LM Studio (`/v1`), OpenAI, and Vercel AI Gateway all
expose the same `/chat/completions` contract. One adapter + env config covers
them, minimizing code.
**Trade-off:** Provider-specific features (e.g. Ollama-native endpoints) aren't
used. Not needed for our use case.

## ADR-0012: Build our own thin AI abstraction (no AI SDK) for Slice 3

**Decision:** Expose a small `lib/ai` `AIProvider` interface implemented with
`fetch`; add no AI SDK dependency.
**Why:** The project explicitly calls for a provider abstraction we own, local-
first, zero budget, avoiding overengineering. The adapter is ~1 small file. The
interface is the seam, so we can later delegate to the Vercel AI SDK / AI Gateway
behind it without changing feature code.
**Trade-off:** We forgo SDK conveniences (streaming, `generateObject`) for now;
they can be added behind the same interface when a feature needs them.

---

## ADR-0011: Per-user articles via `user_id` (not a shared/join model)

**Decision (Slice 2):** Add `articles.user_id` (FK, cascade) and a unique
constraint on `(user_id, url)`; keep reading-memory columns on the article row.
**Why:** Simplest correct per-user model. Each user owns their saved rows;
duplicates are per-user. Fulfils ADR-0002's promise with a minimal migration.
**Trade-off:** The same URL saved by two users is stored twice (no dedup). A
shared-article + per-user reading-state join table is a later optimization (needed
for cross-user recommendations), deliberately deferred (YAGNI).

## ADR-0010: `trustHost: true` for Auth.js

**Decision:** Set `trustHost: true` in the NextAuth config.
**Why:** Auth.js v5 throws `UntrustedHost` under `next start` / self-hosting on
localhost. Vercel sets this automatically, but an explicit value makes local prod
and any self-host work. Verified: without it, all `/api/auth/*` returned 500.
**Trade-off:** We assert the host is trusted; fine because we control deployment.

## ADR-0009: No Auth.js DB adapter in Slice 2

**Decision:** Use Credentials + JWT with manual user lookup; do NOT install
`@auth/drizzle-adapter` or create accounts/sessions/verificationTokens tables yet.
**Why:** Credentials+JWT don't need an adapter. Adding it now would mean
maintaining adapter-shaped tables we don't use. Introduce it with OAuth (YAGNI).
**Trade-off:** A small amount of rework when OAuth lands (add adapter + tables).

## ADR-0008: Auth.js Credentials provider (email + password)

**Decision (Slice 2):** Authenticate with Auth.js v5 Credentials (email +
password, bcryptjs), JWT sessions.
**Why:** Only fully self-contained option — zero budget, no external service,
local-first, fully buildable unattended. OAuth would need credentials we can't
provision without the user.
**Trade-off:** Auth.js discourages Credentials for large production apps; the
provider list is the seam to add OAuth/email later. Acceptable for an MVP.

---

## ADR-0007: Force-dynamic for DB-backed pages (Slice 1)

**Decision:** Mark DB-reading pages with `export const dynamic = 'force-dynamic'`.
**Why:** Next.js 16 would otherwise attempt to prerender these routes at build
time, when the database may be unreachable, and could serve stale cached data.
**Trade-off:** No static optimization for these routes (acceptable — they are
inherently per-request). When Cache Components is enabled later, migrate to
`connection()` / `use cache` semantics (route segment `dynamic` is removed under
Cache Components).

## ADR-0006: shadcn/ui from the start

**Decision:** Adopt shadcn/ui in Slice 1 rather than plain Tailwind.
**Why:** It is part of the target stack, the cost to adopt is low, and it gives
consistent, accessible primitives (Button, Input, Card) from day one.
**Trade-off:** Slightly more initial setup; components are vendored into the repo
(which is the shadcn model — we own the code).

## ADR-0005: jsdom for content extraction

**Decision:** Use jsdom as the DOM for Mozilla Readability.
**Why:** Readability is developed and tested against jsdom; highest reliability
for the MVP.
**Trade-off:** Larger dependency / bundle than `linkedom`. If serverless cold
starts or bundle size become a problem, `linkedom` is a drop-in-ish optimization.

## ADR-0004: Single `postgres.js` driver for local + Neon

**Decision:** Use the `postgres` (postgres.js) driver over TCP for both local
development and production Neon.
**Why:** One driver, one code path. Vercel Fluid Compute runs real Node.js with
persistent TCP, so a serverless-specific HTTP driver is unnecessary. Neon accepts
standard TCP connections.
**Trade-off:** None significant for our scale. Can switch to `@neondatabase/serverless`
later if we move logic to the Edge runtime (not planned).

## ADR-0003: Drizzle ORM

**Decision:** Use Drizzle ORM with `drizzle-kit` migrations.
**Why:** TypeScript-native, lightweight, type-safe, low-magic, excellent
serverless/Neon fit. Easy to read and reason about.
**Trade-off:** Smaller ecosystem than Prisma; no GUI as rich as Prisma Studio
(Drizzle Studio is sufficient).

## ADR-0002: Single implicit user (no auth in Slice 1)

**Decision:** Slice 1 assumes one implicit user. Reading-memory columns live on
the article row; there is no `user_id`.
**Why:** Auth is deferred; this is the simplest model that still captures reading
behavior.
**Trade-off:** A migration is required when Auth.js lands (introduce `users`, move
reading memory to a per-user join table). Acceptable and planned.

## ADR-0001: Decompose the platform into slices

**Decision:** Build the "AI Information Operating System" as a sequence of small,
independently shippable slices, each with its own design spec and feature docs.
**Why:** The product spans ~8 subsystems. A single big-bang design would invite
overengineering and be hard to review. Slices keep scope, risk, and documentation
manageable.
**Trade-off:** Some later rework at slice boundaries (e.g., adding `user_id`).
Worth it for clarity and momentum.

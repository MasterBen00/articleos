# ArticleOS — Feature Backlog (Beyond the 7-Slice Roadmap)

The original seven-slice roadmap **and** Slices 8–12 are complete (see
`roadmap.md`). This file is the prioritized backlog of what's left to grow
ArticleOS further; the "Update" note below records what's already shipped.

> **Update:** Slices 8–12 + the dashboard are **built**. Done: #1 #2 #3 #5
> (Slice 8), #4 #11 (Slice 9), #6 #7 (Slice 10), #9 #10 + settings (Slice 11),
> #14 RAG chat + the **Dashboard** (Slice 12).
>
> **Next proposed work** is grouped as **Tier 6 — Production hardening**
> (pagination, rate limiting, loading/error UI, component tests, durable job
> queue) and **Tier 7 — Feature depth** (streaming AI, multi-turn chat, inline
> highlights, library keyboard nav) — see Slices 13–14 in the groupings below.
> Credential-dependent items (**OAuth**, email) and the Vercel/Neon deploy are
> out of scope for now.

Status legend: **Proposed** (not started), **Done** (shipped). Effort: S (hours), M (a day-ish),
L (multi-day). "Leverages" = existing building blocks it reuses.

---

## ⬜ Open work (not yet built) — read this first

**Built:** Slices 1–12 are complete. The authoritative "what's built" lists are
`docs/roadmap.md` and `docs/features/_index.md` (everything there is *Completed*),
and the per-slice "(done)" summary in `CLAUDE.md`.

**NOT built yet (the actual open work):**

- **Tier 6 — Production hardening → Slice 13:** #15 pagination, #16 rate limiting,
  #17 loading/error UI, #18 component tests, #19 durable job queue.
- **Tier 7 — Feature depth → Slice 14:** #20 streaming AI, #21 multi-turn chat,
  #22 inline highlights, #23 library keyboard navigation.
- **Partially built:** #5 reader font-size/width (dark-mode toggle is done),
  #8 tag/category browse pages (filtering is done), #12 OAuth + email
  (settings / change-password / delete are done).
- **Out of scope for now:** Vercel/Neon deploy.

> **Tiers 1–5 below are the original idea list and have all shipped as Slices
> 8–12** — treat their per-item "Proposed/Effort" headers as *historical*. Trust
> the "Built vs. NOT built" lists above and `features/_index.md`, not those labels.

---

## Tiers 1–5 (historical — shipped as Slices 8–12)

## Tier 1 — High impact, leverages existing infrastructure

### 1. Article management (CRUD gap) — Proposed · S
Delete, archive, and star/favorite articles; manual mark read/unread.
**Why:** There is currently no way to remove or archive an article — the most
obvious missing operation.
**Leverages:** existing `articles` table + auth-scoped actions.
**Adds:** `is_archived` / `is_favorite` columns; delete/archive/star actions;
card + reader controls.

### 2. Library search + filters + sort — Proposed · M
Search (title/summary/tags) and filter by status (Unread/Reading/Read),
category, tag, and source/feed; sort by date / engagement.
**Why:** The library is one newest-first list; it won't scale past a few dozen.
**Leverages:** `category`, `tags`, `feed_id`, reading-status derivation already
stored. Postgres full-text (`tsvector`) or trigram to start.

### 3. Semantic search + "Related articles" — Proposed · M
Reader-page "Related articles" (cosine over embeddings) and search-by-meaning.
**Why:** Embeddings are generated but only used for the "For you" ranking.
**Leverages:** `articles.embedding`, `lib/recommend/score.ts` cosine.

### 4. Auto-enrich on ingestion (background) — Proposed · M
Run the LangGraph enrichment automatically after save / RSS fetch instead of a
manual button.
**Why:** Makes summaries/tags/embeddings ambient; powers Tiers 2–3 "for free".
**Leverages:** `lib/enrich`. Needs a lightweight job mechanism (`after()` /
queue) — see Tier 4 #13.

---

## Tier 2 — Richer reading experience

### 5. Reader settings — Proposed · S
Dark-mode toggle, font size, column width.
**Leverages:** `globals.css` already defines `.dark`; just needs a switch +
persisted preference.

### 6. Highlights & notes (annotations) — Proposed · L
Select text to highlight; per-article notes panel.
**Adds:** `highlights` table (article_id, user_id, range, note).

### 7. Keyboard shortcuts + resume position — Proposed · S/M
`j/k` between articles, `s` to save, restore scroll position on reopen.
**Leverages:** `max_scroll_pct` already tracked.

### 8. Browse by tag / category — Proposed · S
Tag chips become links to filtered views; a category overview page.
**Leverages:** Tier 1 #2 filters.

---

## Tier 3 — Discovery & input

### 9. Quick-save — Proposed · M
Bookmarklet / share target / bulk "paste many URLs".
**Leverages:** `addArticle` ingestion.

### 10. Feeds polish — Proposed · M
OPML import/export, full Readability extraction of feed items, surface feed
fetch errors.
**Leverages:** `lib/feeds`, `lib/ingest/extract`.

### 11. Daily digest — Proposed · M
AI-written roundup of new feed items.
**Leverages:** `lib/ai` summarizer + cron infra.

---

## Tier 4 — Account & platform

### 12. Settings / account page — Proposed · M
Change password, delete account; then OAuth (Google/GitHub), email verification,
password reset.
**Leverages:** Auth.js provider seam (add `@auth/drizzle-adapter` + accounts/
sessions tables for OAuth — see ADR-0009).

### 13. Scale & quality — Proposed · M/L
Pagination / infinite scroll, a background job queue, pgvector for similarity at
scale, rate limiting on auth/AI endpoints.

---

## Tier 5 — Advanced AI

### 14. Chat with your library (RAG) — Proposed · L
"Ask your reading" — retrieve by embedding, answer with citations.
**Leverages:** `articles.embedding` + `lib/ai`.

---

## Dashboard / Overview (cross-cutting) — Proposed · M

A single "home/overview" surface that brings the app together. See the analysis
in this doc's companion discussion; the recommended MVP is a **lightweight
overview**, not a heavy analytics suite:

- **Top:** "Continue reading" + "For you" (already built) + newest feed items.
- **At a glance:** counts (unread / reading / read), articles added this week,
  total time read, top sources, top tags.
- **Optional later:** charts (reading over time, category breakdown), streaks.

**Recommendation:** the library page is already the hub, so a separate dashboard
is **optional, not required**. A small overview band on the existing home (stats +
recent activity) delivers 80% of the value cheaply. A dedicated `/dashboard` with
charts is worth it only once there's enough history to make it interesting.
**Leverages:** reading-memory columns, `getRecommendations`, `listFeeds` counts.

---

## Tier 6 — Production hardening (proposed "Tier A")

Makes the (feature-complete) app robust at scale. All buildable without external
credentials.

### 15. Pagination / infinite scroll — Proposed · M
The library currently loads **every** row (`listArticles` / `queryArticles` have
no `LIMIT`/`OFFSET`); this degrades past a few hundred articles.
**Adds:** cursor or page-based queries + UI (load-more / infinite scroll).
**Leverages:** `lib/articles/queries.ts`, existing filters.

### 16. Rate limiting — Proposed · M
Auth (`/api/auth`), AI actions (summary / enrich / ask / digest), and ingestion
have no throttling — abuse and AI-cost risk.
**Adds:** a small limiter (e.g. Vercel Runtime Cache / Upstash, or a DB counter)
applied in the relevant server actions / route handlers.

### 17. Loading & error UI — Proposed · S/M
No `loading.tsx` / `error.tsx` / custom `not-found.tsx`; users see blank waits and
unstyled crashes.
**Adds:** route-level loading skeletons, error boundaries, a styled 404.

### 18. Component / integration tests — Proposed · M
Tests today are pure-logic (vitest) + DB e2e scripts; no React component coverage.
**Adds:** RTL/vitest tests for key client components (forms, controls, ask chat).

### 19. Durable job queue — Proposed · M/L
Replace the current ambient-AI mechanism — **DB-as-queue (`enriched_at IS NULL`)
+ Next `after()` for immediacy + the hourly cron for catch-up** — with a real
queue that has retries-with-backoff, attempt limits, concurrency control, a
dead-letter path, and visibility.
**Options:** a `jobs` table (status / attempts / next_run_at) drained by a worker
route, or Vercel Queues.
**Why later:** the current approach is self-healing and fine at personal scale;
this earns its keep with many users/articles or when you need priorities/retries.
**Supersedes/expands** the "background job queue" note in #13.

---

## Tier 7 — Feature depth (proposed "Tier B")

Deepens features that already exist; nice UX wins, buildable autonomously.

### 20. Streaming AI responses — Proposed · M
Stream tokens for `/ask` answers and article summaries instead of waiting for the
whole response — big perceived-speed win, especially on local models.
**Adds:** a `completeStream` on the AI provider + streamed Server Action / route.
**Leverages:** `lib/ai`.

### 21. Multi-turn chat in /ask — Proposed · M
Follow-up questions with conversation context (currently single-turn, not
persisted).
**Adds:** thread state (optionally a `chats`/`messages` table for history).
**Leverages:** `lib/chat`.

### 22. Inline highlight rendering — Proposed · M/L
Render saved highlights as marks within the article body (today they live only in
the Highlights panel).
**Note:** needs robust range serialization over sanitized HTML — the reason it was
panel-only in Slice 10.
**Leverages:** `highlights` table, `lib/highlights`.

### 23. Library keyboard navigation — Proposed · S
`j`/`k` to move between cards, `Enter` to open — complements the reader shortcuts
already built (Slice 10).
**Leverages:** existing `LibraryControls` keyboard handling.

---

## Suggested next slices (groupings)

- **Slice 8 — Library Power Tools (DONE):** #1 delete/archive/star + #2 search/
  filters + #3 Related/semantic + #5 dark-mode toggle + overview band.
- **Slice 9 — Ambient AI (DONE):** #4 auto-enrich + #11 daily digest (on-demand).
  #13 durable job queue still proposed (currently `enriched_at IS NULL` + cron).
- **Slice 10 — Reading Studio (DONE):** #6 highlights/notes + #7 shortcuts/resume.
- **Slice 11 — Account & Discovery (DONE, OAuth deferred):** settings (name/
  password/delete) + #9 quick-save + #10 feeds polish. OAuth still proposed.
- **Slice 12 — Ask Your Reading + Dashboard (DONE):** #14 RAG chat (with
  citations) + the `/dashboard` visualizations.
- **Slice 13 — Production Hardening (proposed):** #15 pagination + #16 rate
  limiting + #17 loading/error UI + #18 component tests (+ optionally #19 durable
  job queue).
- **Slice 14 — Feature Depth (proposed):** #20 streaming + #21 multi-turn chat +
  #22 inline highlights + #23 library keyboard nav.

> Not planned for now: deploy to Vercel + Neon (everything is deploy-ready), and
> the credential-dependent items (OAuth #12, email).

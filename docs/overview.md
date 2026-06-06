# ArticleOS — Overview

## What this project is

ArticleOS is an **AI Information Operating System**: a platform that collects
information from public sources, organizes it intelligently, remembers user
reading behavior, and creates personalized reading experiences.

## Core idea (the loop)

```
collect  →  organize  →  read  →  remember  →  personalize
```

A user feeds in sources (URLs today; RSS, feeds, and AI-curated discovery later).
The system extracts clean, readable content, stores it, and tracks how the user
reads. Over time it uses that memory — plus local/remote AI — to surface the most
relevant things to read next.

## Constraints

- Build from scratch, deploy on Vercel, zero budget initially.
- Local AI models first (Ollama / LM Studio) behind a provider abstraction layer.
- MVP first; avoid overengineering and premature optimization.
- Prioritize maintainability and documentation.

## Current status

**Slices 1–3 are complete and verified.**

- **Slice 1 — Collect → Read → Remember:** submit a URL → extract a clean article
  (Readability/jsdom) → sanitize → store in Postgres (Drizzle) → read in a clean
  reader UI → record reading state. ✅
- **Slice 2 — Authentication:** Auth.js v5 email/password accounts (Credentials +
  JWT, bcryptjs). Every library and reading-memory row is **per-user**; app
  routes are protected and data is scoped to the signed-in user. ✅
- **Slice 3 — AI provider abstraction + summary:** a provider-agnostic `lib/ai`
  layer (OpenAI-compatible; Ollama / LM Studio / hosted) and the first AI feature —
  an on-demand, persisted article **summary** in the reader. ✅
- **Slice 4 — Reading-behavior memory:** active time-on-page and scroll depth are
  captured per user/article and surfaced as an Unread / Reading / Read status. ✅
- **Slice 5 — Recommendations:** a personalized "For you" (Continue reading +
  Recommended) ranking the user's library by AI content-embedding similarity to
  their taste, blended with source affinity and recency (graceful heuristic
  fallback when embeddings aren't configured). ✅
- **Slice 6 — RSS / external discovery:** subscribe to RSS/Atom feeds; new items
  are fetched (manually and via cron) and added to the library, flowing into the
  reader, reading-memory, and recommendations. ✅
- **Slice 7 — LangGraph enrichment:** an "Analyze with AI" workflow
  (summarize → tag → classify → embed) over the AI abstraction; tags + category
  surface in the reader and library. ✅

**All seven planned slices are complete** — the full loop (collect → read →
remember → personalize) plus AI enrichment.

Beyond the roadmap, two more slices are built:

- **Slice 8 — Library Power Tools:** delete/archive/star, search + filters + sort,
  semantic "Related articles", an overview band, and a dark-mode toggle. ✅
- **Slice 9 — Ambient AI:** articles auto-enrich in the background after they're
  saved (and via a cron catch-up), plus a `/digest` page with an on-demand AI
  overview of recent unread reading. ✅
- **Slice 10 — Reading Studio:** highlights & notes, resume-where-you-left-off,
  and reader keyboard shortcuts. ✅
- **Slice 11 — Account & Discovery:** a `/settings` page (name / password /
  delete account), quick-save (bookmarklet, `/save`, bulk paste), and feeds
  polish (OPML import/export, error surfacing, full-extraction fallback). OAuth
  is deferred. ✅
- **Slice 12 — Ask Your Reading + Dashboard:** `/ask` answers questions grounded
  in your library with citations (RAG), and `/dashboard` visualizes your reading
  (stats, 14-day activity, top categories/sources/tags). ✅

Remaining ideas (OAuth, a durable job queue, multi-turn chat, richer charts) live
in `backlog.md`.

See `roadmap.md` for what comes after, and `docs/features/` for per-feature docs.

## How the product is built

The platform is **decomposed into sub-projects** (slices). Each slice gets its own
design spec (`docs/superpowers/specs/`), implementation, and feature docs. This
keeps each step small, reviewable, and well-documented.

## Key entry points for a new contributor (or AI session)

- `docs/architecture.md` — how the system is structured.
- `docs/setup.md` — how to run it locally.
- `docs/decisions.md` — why the important choices were made.
- `docs/roadmap.md` — what's done and what's next.
- `docs/features/_index.md` — index of all features and their status.

# ArticleOS — Slice 1 Design ("Collect → Read → Remember")

**Date:** 2026-06-06
**Status:** Approved (pending implementation plan)

## Context

ArticleOS is an "AI Information Operating System" — a platform that collects
information from public sources, organizes it intelligently, remembers reading
behavior, and creates personalized reading experiences.

The full product is a platform of ~8 independent subsystems (ingestion, storage,
reader UI, auth, reading-behavior memory, AI provider abstraction,
personalization, RSS + LangGraph workflows). It is being **decomposed into
sub-projects**, each with its own design → plan → implementation cycle.

This document specifies **Slice 1**: the thinnest end-to-end loop that proves the
foundation, with **no AI, no auth, no RSS**.

## Goal

Submit a URL → extract a clean article → store it → read it in a clean reader UI
→ record that it was read.

## Locked Decisions

| Area | Decision | Rationale |
|------|----------|-----------|
| Scope | Thin end-to-end slice; defer AI/auth/RSS | MVP first, avoid overengineering |
| User model | Single implicit user (no `user_id` column yet) | Simplest; migrate when Auth.js lands |
| Reading tracking | `is_read`, `first_opened_at`, `last_opened_at`, `open_count` | Minimal seed of the future "memory" system |
| DB access | Drizzle ORM + `drizzle-kit` migrations | TS-native, lightweight, strong serverless/Neon fit |
| DB driver | `postgres.js` over TCP for both local + Neon | One driver; Fluid Compute supports persistent Node.js |
| Dev DB | Local Postgres; Neon in production | Fast offline iteration; same engine in prod |
| Extraction DOM | `jsdom` | Reliable; what Mozilla Readability is tested against. `linkedom` is a future bundle-size optimization |
| UI | shadcn/ui + Tailwind from the start | Part of the target stack; low cost to adopt now |

## Architecture (3 small units)

### 1. Ingestion — `lib/ingest/`
A single async Server Action: `addArticle(url)`.
- Fetch the URL's HTML server-side.
- Parse with **Mozilla Readability** over a **jsdom** DOM.
- Extract `title`, `byline`, `content` (clean HTML), `textContent`, `excerpt`,
  `siteName`, `length`.
- **Sanitize** the extracted HTML before storing (untrusted content from
  arbitrary sites must not be able to execute scripts in the reader).
- Store the row, return the id.
- Runs synchronously in the Server Action (Fluid Compute → real Node.js, 300s
  timeout, so no queue/background job needed for MVP).

### 2. Storage — `lib/db/`
Drizzle schema. One table:

```
articles
  id              uuid pk
  url             text unique not null
  title           text
  byline          text
  site_name       text
  excerpt         text
  content_html    text           -- sanitized readable HTML
  text_content    text           -- plain text (future AI/search)
  word_count      integer
  -- reading memory (single implicit user)
  is_read         boolean default false
  first_opened_at timestamptz
  last_opened_at  timestamptz
  open_count      integer default 0
  created_at      timestamptz default now()
```

Migrations via `drizzle-kit`. Same `postgres.js` driver for local + Neon.

### 3. Reader UI — `app/`
Three routes, shadcn/ui (`Button`, `Input`, `Card`) + Tailwind:
- `/` — **library**: list of saved articles (title, site, excerpt, read/unread
  badge) + an "Add URL" form.
- `/read/[id]` — **reader**: renders sanitized `content_html`; on open, fires a
  Server Action that bumps `open_count`, sets timestamps, marks `is_read`.
- The Add-URL form posts to `addArticle`, then revalidates the library.

## Data Flow

```
[Add URL form] --url--> addArticle() server action
   -> fetch(url) -> jsdom -> Readability -> sanitize-html
   -> insert into articles (Drizzle) -> revalidate "/"
[Library /] -> read articles (Drizzle) -> render list
[Reader /read/[id]] -> read one article -> render content_html
   -> markOpened(id) server action -> update read-memory columns
```

## Error Handling
Each failure returns a clear message to the form:
- Invalid / malformed URL
- Fetch failure (network, non-200, non-HTML content type)
- Readability returns `null` (unparseable page)
- Duplicate URL (unique constraint) → surface "already saved"

## Security
- Sanitize extracted HTML (`sanitize-html` or DOMPurify) **before** persisting.
- Validate and normalize the input URL before fetching.

## Testing
- Unit: extraction (fixture HTML → expected fields), sanitization (script
  stripped), URL validation.
- Integration: `addArticle` against a test Postgres DB (insert + duplicate path).
- Reader: `markOpened` updates timestamps / increments `open_count` / sets
  `is_read`.

## Out of Scope (Slice 1)
Auth, AI / Ollama / LM Studio, provider abstraction, recommendations, RSS,
LangGraph, tags/categories, search, full-text indexing.

## Next.js 16 Caveat
Per `AGENTS.md`, this Next.js has breaking changes vs. common knowledge. Read the
bundled `node_modules/next/dist/docs/` (Server Actions, data fetching, routing)
**before** writing feature code.

## Required Project Docs (per project rules)
Before feature code, create: `docs/overview.md`, `docs/architecture.md`,
`docs/roadmap.md`, `docs/setup.md`, `docs/decisions.md`,
`docs/features/_index.md`, `docs/features/article-ingestion.md`,
`docs/features/reader-ui.md`.

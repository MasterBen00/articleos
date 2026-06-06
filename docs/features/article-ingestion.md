# Article Ingestion

## Status

Completed (Slice 1)

## Purpose

Turn a public URL into a clean, readable, safely-stored article. This is the
"collect" step of the ArticleOS loop.

## Requirements

- Accept a URL submitted by the user.
- Validate and normalize the URL (http/https only).
- Fetch the page HTML server-side.
- Extract the main readable content (title, byline, site name, excerpt, content
  HTML, plain text, word count) using Mozilla Readability.
- Sanitize the extracted HTML before storing (no scripts, no event handlers, no
  unsafe URLs).
- Persist the article; reject duplicates (same URL) gracefully.
- Return a clear result/error to the UI.

## Technical Design

- **`lib/ingest/url.ts`** — `normalizeUrl(input)`: trims, validates protocol,
  returns a canonical URL string or throws a typed error.
- **`lib/ingest/extract.ts`** — `extractArticle(url)`: fetches HTML (with a
  browser-like User-Agent and a timeout), builds a jsdom `JSDOM`, runs
  `Readability`, returns structured fields. Throws if the page is unparseable or
  the fetch fails / returns non-HTML.
- **`lib/ingest/sanitize.ts`** — `sanitizeArticleHtml(html)`: `sanitize-html`
  with an allowlist suited to article content (headings, paragraphs, lists,
  links, images, blockquotes, code, tables); strips scripts/styles/iframes and
  dangerous attributes; forces safe link/image protocols.
- **`lib/ingest/actions.ts`** — `addArticle(formData)`: `'use server'`
  orchestrator: normalize → extract → sanitize → insert (Drizzle) →
  `revalidatePath('/')`. Returns `{ ok, id }` or `{ ok: false, error }`.

Runs in the Node.js runtime (jsdom + postgres.js). Synchronous within the Server
Action — no queue (Fluid Compute gives a 300s timeout, ample for a single fetch).

## Implementation Steps

1. Add `articles` table to `lib/db/schema.ts`.
2. Implement `url.ts`, `extract.ts`, `sanitize.ts`.
3. Implement `addArticle` server action.
4. Wire the add-URL form (see Reader UI).
5. Tests: URL validation, extraction on fixture HTML, sanitization strips scripts,
   duplicate handling.

## Completed Work

- `articles` table + generated/applied migration (`drizzle/0000_*.sql`).
- `lib/ingest/url.ts` — URL validation/normalization (http(s) only, strips hash).
- `lib/ingest/extract.ts` — fetch (browser UA, 15s timeout, content-type check) +
  Readability over jsdom; `parseArticle` split out for testing.
- `lib/ingest/sanitize.ts` — `sanitize-html` allowlist; strips scripts/iframes/
  handlers/unsafe schemes; forces `rel`/`target` on links.
- `lib/ingest/actions.ts` — `addArticle` server action (normalize → extract →
  sanitize → insert → `revalidatePath('/')`); maps errors to user messages;
  detects duplicate (SQLSTATE 23505, including Drizzle-wrapped `.cause`).
- Tests: `url.test.ts`, `sanitize.test.ts`, `extract.test.ts` (15 assertions).
- Verified end-to-end against live Postgres + a real Wikipedia URL (3909-word
  extraction, sanitization, insert, duplicate rejection) via
  `scripts/verify-slice1.ts`.

## Remaining Work

- None for Slice 1. Future items are under "Future Improvements".

## Database Changes

`articles` table (Slice 1; Slice 2 added `user_id` + per-user unique on
`(user_id, url)` — see authentication.md):

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | primary key |
| user_id | uuid | FK → users (added in Slice 2), cascade delete |
| url | text | not null; unique per user `(user_id, url)` |
| title | text | |
| byline | text | author/byline if detected |
| site_name | text | |
| excerpt | text | short summary from Readability |
| content_html | text | sanitized readable HTML |
| text_content | text | plain text (future AI/search) |
| word_count | integer | |
| is_read | boolean | default false (reading memory) |
| first_opened_at | timestamptz | reading memory |
| last_opened_at | timestamptz | reading memory |
| open_count | integer | default 0 (reading memory) |
| created_at | timestamptz | default now() |

## API Changes

- Server Action: `addArticle(formData)` in `lib/ingest/actions.ts`.

## Files Created / Modified

- `lib/db/schema.ts`, `lib/db/index.ts`, `drizzle.config.ts`, `drizzle/0000_*.sql`
- `lib/ingest/errors.ts`, `url.ts`, `extract.ts`, `sanitize.ts`, `actions.ts`
- Tests: `lib/ingest/url.test.ts`, `sanitize.test.ts`, `extract.test.ts`
- `scripts/verify-slice1.ts`

## Known Issues

- Some sites block server-side fetches or require JS rendering; those fail
  extraction with a clear error. Out of scope to solve in Slice 1 (no headless
  browser).
- Duplicate detection walks `error.cause` because Drizzle 0.45 wraps driver
  errors in `DrizzleQueryError`.

## Future Improvements

- Swap jsdom → linkedom if bundle/cold-start matters.
- Background/queued ingestion for batch imports.
- Per-user ownership once auth lands.
- Store original raw HTML for re-extraction.

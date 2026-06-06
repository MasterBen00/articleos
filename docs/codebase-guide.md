# ArticleOS - Codebase Guide

This is the contributor and AI-agent map for ArticleOS. It explains how the app
is organized, where major behavior lives, how data flows through the system, and
which files to touch for common changes.

## Read First

For a fresh session, read in this order:

1. `AGENTS.md`
2. `docs/overview.md`
3. `docs/architecture.md`
4. `docs/backlog.md`
5. `docs/features/_index.md`
6. this file

Docs are the source of truth for slice scope and architectural intent. Update
docs before implementation, then sync them again after code changes.

## Product Status

Slices 1-23 are implemented.

Major shipped groups:

- Core collect/read/remember loop
- Auth.js credentials authentication
- Article ingestion and sanitized reader
- Reading memory
- AI provider abstraction
- Summaries, tags, categories, embeddings
- Recommendations and related articles
- RSS feeds and OPML import/export
- LangGraph enrichment
- Library search, filters, saved searches, pagination
- Rate limits and durable jobs
- Streaming Ask and streaming summaries
- Persistent Ask history
- Highlights workspace
- Reader settings, themes, focus mode, listen mode
- Manual tags and article notes
- Capture imports, PDF/EPUB upload, YouTube transcripts, browser extension,
  save-by-email webhook
- Collections, bulk actions, trash
- Flashcards, briefings, connections
- Public share links and richer exports
- Saved/versioned Compose documents
- Jobs observability
- Profile page
- Admin user management

Still deferred:

- OAuth and email account flows
- Production deployment work

## Core Architecture

```text
app/              Next.js App Router UI, route handlers, layouts
lib/              business logic by domain
components/ui/    reusable shadcn/base-ui primitives
drizzle/          generated migrations and snapshots
docs/             product, architecture, decisions, feature docs
scripts/          verification scripts
extension/        MV3 browser extension
auth.ts           Auth.js configuration
```

Rule of thumb:

- `app/` should orchestrate UI and call domain functions.
- `lib/` should own business rules, data access, prompt building, parsing, and
  mutations.
- Server Actions and Route Handlers must check auth internally.
- Queries and mutations must be user-scoped unless explicitly public/admin.

## Framework Notes

The project uses:

- Next.js 16 App Router
- React 19
- TypeScript strict mode
- Tailwind v4
- shadcn/ui style primitives
- Auth.js v5 credentials + JWT
- Drizzle ORM with PostgreSQL
- `postgres.js`
- LangGraph for enrichment orchestration
- OpenAI-compatible local-first AI provider abstraction

Next.js 16 request APIs are async. Pages with `params` or `searchParams` await
those props. DB-backed app pages use dynamic rendering.

## App Routes

### Root And Auth

- `app/layout.tsx`
  - root metadata, fonts, theme bootstrap, favicon metadata
- `app/icon.svg`
  - browser tab icon
- `app/loading.tsx`, `app/not-found.tsx`, `app/global-error.tsx`
  - global route boundaries
- `app/(auth)/signin/page.tsx`
  - sign-in page
- `app/(auth)/signup/page.tsx`
  - sign-up page
- `app/(auth)/auth-form.tsx`
  - shared auth form

### Authenticated App Shell

- `app/(app)/layout.tsx`
  - authenticated layout guard
  - sticky app shell
  - desktop nav with primary links and `More`
  - mobile menu
  - name/email profile badge
  - sign out action
- `app/(app)/components/app-nav.tsx`
  - responsive navigation and active route states
- `app/(app)/components/theme-toggle.tsx`
  - light/dark toggle

### Library

- `app/(app)/page.tsx`
  - library homepage
  - save URL form
  - overview stats
  - recommendations
  - search/filter/sort/pagination
  - saved searches
  - trash view
  - bulk selection
- `app/components/add-article-form.tsx`
  - URL save form
- `app/components/article-card.tsx`
  - article list card
- `app/(app)/components/library-controls.tsx`
  - search/filter/sort/view controls
- `app/(app)/components/library-selection.tsx`
  - bulk toolbar and selection state
- `app/(app)/components/trash-list.tsx`
  - restore/delete forever UI
- `app/(app)/components/saved-searches.tsx`
  - saved search controls
- `app/(app)/components/recommendations.tsx`
  - continue/recommended sections
- `app/(app)/components/overview-band.tsx`
  - library stats band

### Reader

- `app/(app)/read/[id]/page.tsx`
  - owned article lookup
  - reader preferences
  - highlights
  - related articles
  - collections
  - public share status
- `insights.tsx`
  - summary style selector and streaming summaries
  - full enrich/re-analyze action
- `highlighter.tsx`
  - text selection, highlight creation, inline rendering
- `highlights-panel.tsx`
  - per-article highlight list
- `reading-tracker.tsx`
  - reading progress updates
- `listen-button.tsx`
  - browser TTS
- `focus-toggle.tsx`
  - focus mode
- `reader-shortcuts.tsx`
  - keyboard shortcuts
- `tag-editor.tsx`
  - manual article tags
- `article-notes.tsx`
  - article note editor
- `add-to-collection.tsx`
  - collection membership toggles
- `share-article.tsx`
  - public article share create/revoke
- `related.tsx`
  - related article links

### Ask

- `app/(app)/ask/page.tsx`
  - conversation list and active chat
  - loads facet/collection scopes
- `ask-chat.tsx`
  - streaming client
  - retrieval mode and scope controls
- `conversation-list.tsx`
  - saved conversation navigation
- `app/api/ask/stream/route.ts`
  - authenticated, rate-limited SSE endpoint
  - validates conversation ownership
  - retrieves contexts
  - streams answer tokens
  - persists messages

### Compose

- `app/(app)/compose/page.tsx`
  - article picker
  - outline/synthesis/compare generation
  - saved document list
- `compose-workspace.tsx`
  - client generation and save action
- `app/(app)/compose/[id]/page.tsx`
  - saved composition editor
  - version history
  - public share controls
- `compose/[id]/compose-editor.tsx`
  - edit/save/share client UI
- `app/share/compose/[token]/page.tsx`
  - public read-only composition view

### Organization

- `app/(app)/collections/page.tsx`
  - collection list and create form
- `collections/create-collection.tsx`
  - create collection client form
- `app/(app)/collections/[id]/page.tsx`
  - collection article list
- `collections/[id]/collection-header.tsx`
  - rename/delete collection UI
- `app/(app)/browse/page.tsx`
  - browse index
- `browse/tags/page.tsx`
  - tag facets
- `browse/categories/page.tsx`
  - category facets
- `browse/sources/page.tsx`
  - source facets
- `browse/facet-list.tsx`
  - shared facet list

### Knowledge And AI Workspaces

- `app/(app)/highlights/page.tsx`
  - global highlight workspace
- `app/(app)/review/page.tsx`
  - flashcard review page
- `review/review-deck.tsx`
  - client flashcard interaction
- `app/(app)/digest/page.tsx`
  - filtered digest article list
- `digest/digest-filters.tsx`
  - digest filters
- `digest/digest-overview.tsx`
  - generate and save briefing
- `app/(app)/briefing/page.tsx`
  - saved briefing snapshots
- `app/(app)/connections/page.tsx`
  - filters, connection edges, explanations
- `connections/connections-graph.tsx`
  - graph visualization and save-cluster action

### Feeds And Capture

- `app/(app)/feeds/page.tsx`
  - feed list, settings, add feed, OPML import
- `feeds/add-feed-form.tsx`
  - add feed
- `feeds/feed-settings.tsx`
  - mute and keyword rules
- `feeds/opml-import.tsx`
  - OPML upload/import
- `feeds/refresh-all-button.tsx`
  - refresh all feeds
- `app/(app)/save/page.tsx`
  - capture hub
- `save/bulk-save.tsx`
  - bulk URL saves
- `save/capture-forms.tsx`
  - import, PDF/EPUB, YouTube capture forms
- `app/api/feeds/opml/route.ts`
  - OPML export
- `app/api/ingest/email/route.ts`
  - email webhook
- `app/api/cron/refresh-feeds/route.ts`
  - feed refresh and job drain cron endpoint

### Operations, Profile, Admin

- `app/(app)/dashboard/page.tsx`
  - reading dashboard
- `dashboard/activity-chart.tsx`, `dashboard/bar-list.tsx`
  - dashboard visuals
- `app/(app)/jobs/page.tsx`
  - background job observability and recovery
- `app/(app)/profile/page.tsx`
  - identity, password, reading stats, workspace shortcuts
- `app/(app)/settings/page.tsx`
  - reader settings, quick save, exports, danger zone
- `settings/reader-settings.tsx`
  - reader preference form
- `settings/settings-forms.tsx`
  - profile/password/delete account forms
- `settings/bookmarklet.tsx`
  - quick-save bookmarklet
- `app/(app)/admin/page.tsx`
  - admin-only user management

### Public Share Routes

- `app/share/[token]/page.tsx`
  - public read-only article share
- `app/share/compose/[token]/page.tsx`
  - public read-only composition share

## Domain Modules

### `lib/db`

- `schema.ts`
  - all Drizzle table definitions and inferred types
- `index.ts`
  - postgres.js singleton and Drizzle client

When changing schema:

1. Edit `lib/db/schema.ts`.
2. Run `pnpm db:generate`.
3. Review generated SQL in `drizzle/`.
4. Run `pnpm db:migrate`.

### `lib/auth`

- `users.ts`
  - user lookup/create helpers
- `actions.ts`
  - sign-in/sign-up actions
- `account-actions.ts`
  - update display name, change password, delete account
- `password.ts`
  - hash and verify passwords
- `validate.ts`
  - auth input validation

Auth uses Credentials + JWT. Session user includes `id` and optional `role`.

### `lib/admin`

- `access.ts`
  - admin checks and `ADMIN_EMAILS` bootstrap helper
- `queries.ts`
  - user list, data counts, admin stats
- `actions.ts`
  - role changes, disable/enable, delete user

Admin access is granted when `users.role = "admin"` or user email appears in
`ADMIN_EMAILS`.

### `lib/ingest`

Handles save/capture:

- URL validation
- extraction with Readability/jsdom
- sanitization
- save flows
- import parsers
- PDF/EPUB extraction
- email payload parsing
- YouTube transcript parsing

Important files:

- `save.ts`
- `extract.ts`
- `sanitize.ts`
- `url.ts`
- `import-parsers.ts`
- `documents.ts`
- `document-format.ts`
- `email.ts`
- `youtube.ts`
- `actions.ts`

External HTML is untrusted. Sanitize before storing or rendering.

### `lib/articles`

Library domain:

- `queries.ts`
  - article list/page queries
  - stats
  - facets
  - export shaping
  - owned article lookup
- `actions.ts`
  - archive, favorite, read/unread, trash, restore, purge, reading memory
- `filters.ts`
  - parse library filter query params
- `serialize.ts`
  - serialize filters back to query strings
- `saved-searches.ts`, `saved-search-actions.ts`
  - saved search data/actions
- `collections.ts`, `collection-actions.ts`
  - collection queries and actions
- `collection-name.ts`
  - collection title cleanup
- `metadata-actions.ts`
  - manual tags and notes
- `export.ts`
  - Markdown/CSV/Obsidian/Notion/Readwise formatters

### `lib/reader`

Reader preferences and tools:

- `preferences.ts`
  - enum-like option validation and CSS variable mapping
- `store.ts`
  - preference query/update helpers
- `actions.ts`
  - preference update action
- `speech.ts`
  - TTS chunking
- `lookup.ts`
  - Define/Translate URL helpers

### `lib/reading`

- `progress.ts`
  - clamps reading seconds and scroll percentage

Used by server actions that record reading activity.

### `lib/highlights`

- `actions.ts`
  - create/update/delete highlights and notes
- `queries.ts`
  - per-article and global highlight queries
- `inline.ts`
  - reapply saved highlights into sanitized HTML
- `colors.ts`
  - highlight color palette
- `export.ts`
  - Markdown/CSV export formatters

### `lib/ai`

AI provider abstraction:

- `config.ts`
  - provider selection from env
- `openai-compatible.ts`
  - OpenAI-compatible chat/embedding calls
- `types.ts`
  - provider interfaces
- `summarize.ts`
  - summary prompts, styles, truncation
- `embeddings.ts`
  - embedding helpers
- `json.ts`
  - tolerant JSON extraction
- `actions.ts`
  - non-streaming summary action
- `errors.ts`
  - provider error type

Local-first providers include Ollama and LM Studio. Hosted OpenAI-compatible
providers can be configured with env vars.

### `lib/enrich`

LangGraph enrichment:

- `graph.ts`
  - graph assembly
- `enrich.ts`
  - enrichment entrypoint
- `classify.ts`
  - category parsing/validation
- `tags.ts`
  - tag parsing/validation
- `queue.ts`
  - article enqueue helpers
- `actions.ts`
  - reader re-analyze action

Flow:

```text
summarize -> tag -> classify -> embed -> persist
```

### `lib/recommend`

- `recommend.ts`
  - recommendations and continue-reading
- `related.ts`
  - per-article related articles
- `score.ts`
  - cosine similarity and scoring helpers
- `actions.ts`
  - recommendation refresh/feedback actions

### `lib/chat`

Ask/RAG:

- `retrieve.ts`
  - semantic and keyword retrieval
  - library/highlights/notes modes
  - collection/tag/category/source scopes
- `prompt.ts`
  - source-grounded prompt construction
- `conversations.ts`
  - persisted conversations and messages
- `conversation-actions.ts`
  - rename/delete conversations
- `title.ts`
  - conversation title generation
- `actions.ts`
  - legacy/non-streaming action support

### `lib/digest`

- `filters.ts`
  - digest filter parsing/defaults
- `digest.ts`
  - recent article query for digest
- `prompt.ts`
  - digest prompt construction
- `actions.ts`
  - generate and persist briefing overview

### `lib/briefings`

- `briefings.ts`
  - save and list persisted digest briefings

### `lib/compose`

Writing/output:

- `prompt.ts`
  - outline/synthesis/compare prompts
- `actions.ts`
  - AI generation action
- `documents.ts`
  - saved document queries and public lookup
- `document-actions.ts`
  - create, save version, delete, share/revoke

Tables:

- `compose_documents`
- `compose_versions`

### `lib/connections`

- `graph.ts`
  - embedding-based graph nodes/edges, filters, explanations
- `actions.ts`
  - save visible cluster as collection

### `lib/review`

- `cards.ts`
  - flashcard generation, due cards, review schedule, stats
- `actions.ts`
  - build cards and review/rate card

### `lib/feeds`

- `parse.ts`
  - RSS/Atom parsing
- `fetch.ts`
  - feed fetch
- `refresh.ts`
  - refresh one/all due feeds, save matching items
- `rules.ts`
  - include/exclude keyword rules
- `queries.ts`
  - feed list and feed article links
- `actions.ts`
  - add/delete/refresh/mute/rules actions
- `opml.ts`
  - OPML build/parse

### `lib/jobs`

Durable background work:

- `queue.ts`
  - enqueue and stale-lock rescue
- `worker.ts`
  - claim/process jobs with retry
- `schedule.ts`
  - best-effort scheduling after mutations
- `queries.ts`
  - job dashboard counts and rows
- `actions.ts`
  - drain, rescue, retry

Current job kind:

- `enrich-article`

### `lib/rate-limit`

- `core.ts`
  - DB-backed fixed-window limiter
- `actors.ts`
  - actor key helpers
- `policies.ts`
  - namespaces/windows/limits

### `lib/dashboard`

- `queries.ts`
  - dashboard data
- `activity.ts`
  - fill missing daily buckets

### `lib/streaming`

- `sse.ts`
  - SSE framing and headers
- `client.ts`
  - browser SSE reader for streamed route handlers

## Data Model

Core tables:

- `users`
- `user_preferences`
- `articles`
- `feeds`
- `highlights`
- `conversations`
- `chat_messages`
- `saved_searches`
- `collections`
- `collection_articles`
- `jobs`
- `rate_limits`
- `flashcards`
- `briefings`
- `share_links`
- `compose_documents`
- `compose_versions`

Important columns:

- `articles.deleted_at`
  - soft-delete/trash
- `articles.tags`
  - AI/manual tags as JSON array
- `articles.note`
  - user-authored article note
- `articles.embedding`
  - stored embedding for recommendations/connections
- `users.role`
  - admin role
- `users.disabled_at`
  - disables sign-in
- `jobs.status`, `jobs.attempts`, `jobs.next_run_at`, `jobs.locked_at`
  - durable queue state
- `share_links.token`
  - public article share token
- `compose_documents.share_token`
  - public composition share token

## Main Runtime Flows

### Save Article

1. UI submits URL via Server Action.
2. Auth is checked.
3. Rate limit is enforced where applicable.
4. URL is normalized.
5. Content is fetched/extracted.
6. HTML is sanitized.
7. Article row is inserted or deduped by `(user_id, url)`.
8. Enrichment job is queued if AI is configured.
9. Library paths revalidate.

### Feed Refresh

1. Feed refresh action or cron loads due feeds.
2. Feed XML is fetched and parsed.
3. Feed rules decide which items to save.
4. Items are saved through the shared ingestion path.
5. New articles enqueue enrichment.
6. Errors are stored on the feed row.

### Reader Load

1. Dynamic route awaits `params`.
2. Auth is checked.
3. Owned non-trashed article is loaded.
4. Related articles, highlights, preferences, collections, and share state load
   in parallel.
5. Reader preferences become CSS variables.
6. Reading tracker records progress client-side through Server Actions.

### Ask

1. Client sends question, conversation id, and retrieval scope to
   `/api/ask/stream`.
2. Route validates auth, rate limit, and conversation ownership.
3. User message is persisted.
4. `retrieveContext` fetches library/highlight/note contexts.
5. Prompt is built with sources and conversation history.
6. Provider streams tokens.
7. Assistant message and sources are persisted.
8. Client renders tokens and citations live.

### Compose

1. User selects up to 10 articles.
2. `composeAction` validates kind and ownership.
3. Prompt is built from selected article text.
4. AI output is returned to the client.
5. User can save output into `compose_documents`.
6. Saves create immutable rows in `compose_versions`.
7. Public share token can expose the current saved content.

### Enrichment Jobs

1. Save/feed refresh enqueues `enrich-article`.
2. Worker claims due pending/retry jobs.
3. Worker runs LangGraph enrichment.
4. Job becomes completed, retry, or failed.
5. Jobs page can retry failed jobs, rescue stale locks, or drain due jobs.

### Admin User Control

1. `/admin` calls `requireAdmin`.
2. Admin identity is determined by DB role or `ADMIN_EMAILS`.
3. Page lists users and data counts.
4. Actions can promote/demote, disable/enable, or delete users.
5. Self-destructive admin actions are blocked.

## Auth And Authorization Rules

- Layout guards protect authenticated app pages.
- Server Actions still re-check auth.
- Route Handlers still re-check auth.
- User data queries must include `userId`.
- Public share routes only expose data by valid unrevoked token.
- Admin routes require admin identity.
- Disabled users cannot sign in.

## Public Surfaces

Public without app auth:

- `/signin`
- `/signup`
- `/share/[token]`
- `/share/compose/[token]`
- static icon/metadata routes

Everything else under `app/(app)` is authenticated.

## Environment Variables

Core:

- `DATABASE_URL`
- `AUTH_SECRET`

Admin:

- `ADMIN_EMAILS`
  - comma-separated bootstrap admin emails

AI:

- `AI_PROVIDER`
- `AI_MODEL`
- `AI_EMBED_MODEL`
- `AI_BASE_URL`
- `AI_API_KEY`

Capture/cron:

- `EMAIL_INGEST_SECRET`
- `CRON_SECRET`

See `docs/setup.md` for examples.

## Testing And Verification

Common commands:

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test
pnpm build
```

Targeted verification scripts live in `scripts/verify-slice*.ts`. Some scripts
require `DATABASE_URL` and a migrated local database.

## Coding Conventions

- Keep `app/` thin.
- Put business logic in `lib/<domain>`.
- Keep components small and single-purpose.
- Prefer existing helpers and local patterns.
- Use structured parsers/helpers over ad hoc string manipulation.
- Sanitize external HTML before storage/rendering.
- Keep all mutations auth-scoped.
- Keep public share lookups token-scoped.
- Do not trust client-provided ids without ownership checks.
- Add focused tests for pure logic and risky behavior.
- Use `rg` for code search.
- After schema changes, generate and review migrations.

## Where To Start By Task

| Task | Start here |
|------|------------|
| Product overview | `docs/overview.md`, `docs/user-guide.md` |
| Architecture | `docs/architecture.md` |
| New route | `app/(app)/<route>/page.tsx` and `lib/<domain>/` |
| Ingestion | `lib/ingest/save.ts` |
| URL extraction/sanitization | `lib/ingest/extract.ts`, `lib/ingest/sanitize.ts` |
| Capture imports | `lib/ingest/import-parsers.ts`, `lib/ingest/documents.ts` |
| Auth | `auth.ts`, `lib/auth/` |
| Admin | `lib/admin/`, `app/(app)/admin/page.tsx` |
| Library filters | `lib/articles/filters.ts`, `app/(app)/components/library-controls.tsx` |
| Library queries | `lib/articles/queries.ts` |
| Article actions | `lib/articles/actions.ts` |
| Collections | `lib/articles/collections.ts`, `lib/articles/collection-actions.ts` |
| Reader | `app/(app)/read/[id]/`, `lib/reader/`, `lib/reading/` |
| Highlights | `lib/highlights/`, `app/(app)/highlights/page.tsx` |
| AI provider | `lib/ai/config.ts`, `lib/ai/openai-compatible.ts` |
| Enrichment | `lib/enrich/` |
| Recommendations | `lib/recommend/` |
| Ask | `app/api/ask/stream/route.ts`, `lib/chat/` |
| Digest/briefings | `lib/digest/`, `lib/briefings/` |
| Compose | `lib/compose/`, `app/(app)/compose/` |
| Connections | `lib/connections/`, `app/(app)/connections/` |
| Review flashcards | `lib/review/`, `app/(app)/review/` |
| Feeds | `lib/feeds/`, `app/(app)/feeds/` |
| Jobs | `lib/jobs/`, `app/(app)/jobs/page.tsx` |
| Exports | `lib/articles/export.ts`, `lib/highlights/export.ts`, API export routes |
| Styling/app shell | `app/globals.css`, `app/(app)/layout.tsx`, `app/(app)/components/app-nav.tsx` |
| DB schema | `lib/db/schema.ts`, `drizzle/` |

## Migration Checklist

When a change touches tables or columns:

1. Edit `lib/db/schema.ts`.
2. Run `pnpm db:generate`.
3. Inspect the generated SQL.
4. Run `pnpm db:migrate`.
5. Run `pnpm exec tsc --noEmit`.
6. Run relevant tests.
7. Update docs with the migration and data model change.

## Current Recent Migrations

- `0016_deep_santa_claus.sql`
  - collections and trash support
- `0017_heavy_cable.sql`
  - flashcards, briefings, article share links
- `0018_careful_luke_cage.sql`
  - compose documents and versions
- `0019_aromatic_odin.sql`
  - user role and disabled status for admin controls

## Common Pitfalls

- Forgetting to await Next.js 16 `params` or `searchParams`.
- Adding Server Actions without internal auth checks.
- Querying articles without `userId`.
- Forgetting `deleted_at IS NULL` on normal article surfaces.
- Rendering unsanitized external HTML.
- Assuming AI is configured.
- Assuming embeddings exist for every article.
- Forgetting to revalidate paths after mutations.
- Adding DB columns without Drizzle migration.
- Adding admin UI without a server-side admin check.

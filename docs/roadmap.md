# ArticleOS - Roadmap

The product is built as a sequence of slices. Each slice is independently
useful, documented, and verified.

## Slices 1-7 (completed)

- **Slice 1 - Collect -> Read -> Remember**
  - URL ingestion, sanitized storage, library UI, reader UI, reading memory
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice1-design.md`
  - Verification: `scripts/verify-slice1.ts`
- **Slice 2 - Authentication**
  - Auth.js credentials, per-user scoping, protected app routes
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice2-auth-design.md`
  - Verification: `scripts/verify-slice2.ts`
- **Slice 3 - AI provider abstraction + summary**
  - `lib/ai` abstraction and on-demand persisted summaries
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice3-ai-design.md`
  - Verification: `scripts/verify-slice3.ts`
- **Slice 4 - Reading-behavior memory**
  - Active reading time, scroll depth, derived unread/reading/read status
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice4-reading-memory-design.md`
  - Verification: `scripts/verify-slice4.ts`
- **Slice 5 - Recommendations**
  - Embeddings, taste-profile ranking, heuristic fallback
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice5-recommendations-design.md`
  - Verification: `scripts/verify-slice5.ts`
- **Slice 6 - RSS + scheduled ingestion**
  - Feed subscriptions, refresh, cron route, deduped article import
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice6-rss-design.md`
  - Verification: `scripts/verify-slice6.ts`
- **Slice 7 - LangGraph workflows**
  - Summarize -> tag -> classify -> embed enrichment pipeline
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice7-langgraph-design.md`
  - Verification: `scripts/verify-slice7.ts`

## Slices 8-14 (completed)

- **Slice 8 - Library Power Tools**
  - Delete/archive/star, search/filter/sort, related articles, overview band, dark mode
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice8-library-power-tools-design.md`
  - Verification: `scripts/verify-slice8.ts`
- **Slice 9 - Ambient AI**
  - Auto-enrichment, digest page, cron catch-up
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice9-ambient-ai-design.md`
  - Verification: `scripts/verify-slice9.ts`
- **Slice 10 - Reading Studio**
  - Highlights and notes, resume position, reader shortcuts
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice10-reading-studio-design.md`
  - Verification: `scripts/verify-slice10.ts`
- **Slice 11 - Account & Discovery**
  - Settings, quick-save, OPML import/export, feed error surfacing
  - OAuth remains deferred
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice11-account-discovery-design.md`
  - Verification: `scripts/verify-slice11.ts`
- **Slice 12 - Ask Your Reading + Dashboard**
  - Single-turn RAG with citations, reading dashboard
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice12-ask-and-dashboard-design.md`
  - Verification: `scripts/verify-slice12.ts`
- **Slice 13 - Production Hardening**
  - Library pagination
  - Rate limiting for auth, AI, ingestion, and feed mutations
  - Loading/error/not-found UI
  - Component tests for key client flows
  - Durable enrichment jobs with retries and cron draining
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice13-production-hardening-design.md`
  - Verification: `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 14 - Feature Depth**
  - Streaming `/ask` answers
  - Multi-turn conversational `/ask`
  - Streaming reader summaries
  - Inline highlight rendering in the reader
  - Library keyboard navigation
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice14-feature-depth-design.md`
  - Verification: `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 15 - Reader & Library Polish**
  - Per-user reader settings (font size, line height, column width), persisted
  - Browse pages for tags, categories, and sources (+ a library `source` filter)
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice15-reader-library-polish-design.md`
  - Verification: `scripts/verify-slice15.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 16 - Research Workspace**
  - Persistent Ask history (reopen / continue / rename / delete conversations)
  - Highlight workspace: colors, library-wide `/highlights`, Markdown/CSV export
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice16-research-workspace-design.md`
  - Verification: `scripts/verify-slice16.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 17 - Smarter Curation**
  - Digest upgrades (window, scope, tag/category/source filters)
  - Recommendation feedback (more / less / not interested)
  - Feed quality-of-life (mute, keyword save rules, feed-centric library view)
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice17-smarter-curation-design.md`
  - Verification: `scripts/verify-slice17.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 18 - Knowledge Tools**
  - Search upgrades (relevance ranking, snippets, saved searches)
  - Writing & output (`/compose`: outline / synthesis / compare)
  - Sharing & export (library Markdown/CSV download)
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice18-knowledge-tools-design.md`
  - Verification: `scripts/verify-slice18.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 19 - Capture (get more in)**
  - Import from Pocket / Instapaper / Readwise
  - PDF / EPUB upload ingestion
  - Browser extension (one-click save, under `extension/`)
  - Save-by-email webhook (provider-wired)
  - YouTube transcript ingestion (with pasted-transcript fallback)
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice19-capture-design.md`
  - Verification: `scripts/verify-slice19.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 20 - Reading Experience**
  - Listen mode (browser text-to-speech)
  - Reader themes & fonts (font family + sepia, persisted)
  - Manual tags + freeform per-article notes
  - Focus / distraction-free mode + selection Define/Translate
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice20-reading-experience-design.md`
  - Verification: `scripts/verify-slice20.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- **Slice 21 - Organization**
  - Collections / reading lists
  - Bulk multi-select actions
  - Trash + undo via soft delete
  - Design: `docs/superpowers/specs/2026-06-06-articleos-slice21-organization-design.md`
  - Verification: `scripts/verify-slice21.ts`, plus `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`
- **Slice 22 - Intelligence and Sharing**
  - Highlight flashcards with simple spaced repetition
  - Adjustable brief/detailed/ELI5 streaming summaries
  - Saved briefings from digest overviews
  - Embedding-based knowledge connections
  - Public article share links
  - Obsidian, Notion, and Readwise-oriented library exports
  - Verification: `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`
- **Slice 23 - Research Operations & Knowledge Workspace**
  - Jobs dashboard with queue counts, retry, stale rescue, and drain controls
  - Saved/versioned Compose documents and public composition shares
  - Ask retrieval over library, highlights, or notes with facet scopes
  - Connections filters, graph visualization, explanations, and cluster collections
  - Verification: `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`

## Still proposed

- Deferred credential-dependent work
  - OAuth
  - Email-based flows
- Out of scope for now
  - Vercel/Neon deployment work

## Guiding principles

- MVP first; ship the thinnest useful slice.
- Document before implementing; update docs after.
- Keep units small and replaceable.
- Defer AI/provider complexity behind a stable interface.

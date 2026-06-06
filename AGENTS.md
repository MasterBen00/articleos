<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may
all differ from your training data. Read the relevant guide in
`node_modules/next/dist/docs/` before writing any code. Heed deprecation
notices.
<!-- END:nextjs-agent-rules -->

# ArticleOS Contributor Notes

ArticleOS is an AI-assisted reading app: save articles from public sources, read
them in a clean reader, remember reading behavior, and layer in personalized AI
features such as summaries, enrichment, recommendations, feeds, RAG Q&A, a
dashboard, durable background jobs, and streaming AI UX.

## Core constraints

- Build from scratch; deploy on Vercel; zero budget initially.
- Local AI models first (Ollama / LM Studio) behind a provider abstraction layer.
- MVP first. Avoid overengineering and premature optimization.
- Prioritize maintainability and documentation.

## Current stack and architecture

- Next.js 16 App Router, React 19, TypeScript, Tailwind v4, shadcn/ui.
- PostgreSQL with Drizzle ORM and `postgres.js`.
- Auth.js v5 Credentials + JWT.
- Server-first app structure: keep `app/` thin, put business logic in `lib/`.
- AI flows go through `lib/ai` using an OpenAI-compatible chat and embeddings layer.
- Enrichment orchestration lives in `lib/enrich` via LangGraph.
- Streaming UX uses SSE route handlers and client readers in `lib/streaming`.
- Background enrichment is durable via `lib/jobs`.
- Abuse protection uses DB-backed fixed-window limits in `lib/rate-limit`.

## Project status

- Slices 1-20 are implemented and documented.
- Slice 13 added pagination, rate limits, route boundaries, durable jobs, and
  component tests.
- Slice 14 added streaming ask, multi-turn ask, streaming summaries, inline
  highlights, and library keyboard navigation.
- Slice 15 added reader settings and browse pages.
- Slice 16 added persistent Ask history and the highlight workspace.
- Slice 17 added digest filters, recommendation feedback, and feed quality-of-life.
- Slice 18 added search ranking/snippets/saved searches, `/compose`, and export.
- Slice 19 added Capture: service imports, PDF/EPUB upload, a browser extension
  (`extension/`), a save-by-email webhook, and YouTube transcript ingestion.
- Slice 20 added Reading experience: listen mode (TTS), reader fonts + sepia
  theme, manual tags + per-article notes, focus mode + selection Define/Translate.
- Backlog items 1-10, Capture (13-17), and Reading experience (18-21) have
  shipped; remaining work is deferred OAuth/email login and deployment
  (`docs/backlog.md`).
- Treat docs as the source of truth for slice scope and architectural intent.

## Repo conventions

- Docs-first is mandatory: before writing feature code, create or update the
  relevant docs in `docs/`, then implement, then bring docs back in sync.
- If docs and code disagree, stop and reconcile them before continuing.
- Extracted or external HTML is untrusted; always sanitize before storing or
  rendering.
- Keep components small and single-purpose; avoid unnecessary abstractions.
- Follow Next.js 16 async request API rules: `params`, `searchParams`,
  `cookies()`, and `headers()` must be handled with the current docs in mind.
- Prefer route handlers plus Web Streams for token streaming; Server Actions are
  still used for mutations and non-streaming workflows.
- Do not assume `.next` generated files are authoritative source material.

## Where to look first

- `docs/overview.md` for current product status.
- `docs/architecture.md` for system structure and runtime flow.
- `docs/codebase-guide.md` for repo layout and entry points.
- `docs/user-guide.md` for the actual end-user experience.
- `docs/decisions.md` for ADRs and trade-offs.
- `docs/features/` for feature-specific behavior and status.
- `docs/superpowers/specs/` for per-slice design specs.

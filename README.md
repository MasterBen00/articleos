# ArticleOS

An AI Information Operating System for personal reading: save articles from the
open web, read them in a clean reader, remember how you read, and get
personalized AI-assisted help from your own library.

> Status: Slices 1-14 are complete. Lint, tests, typecheck, and production build
> are green. See [docs/roadmap.md](docs/roadmap.md).

## What it does

| Capability | Where |
|------------|-------|
| Save a URL into a clean sanitized article | library form, `/save`, quick-save bookmarklet, bulk save |
| Private per-user accounts and library | `/signin`, `/signup`, `/settings` |
| Clean reader with reading-memory, resume, highlights, shortcuts | `/read/[id]` |
| AI summary, tags, category, embedding, enrichment | reader insights |
| Personalized recommendations and related articles | library + reader |
| RSS/Atom subscriptions and OPML import/export | `/feeds` |
| Ask questions over your saved reading with citations | `/ask` |
| Streaming AI answers and streaming summaries | `/ask`, reader insights |
| Reading dashboard and digest | `/dashboard`, `/digest` |
| Durable background enrichment and production hardening | internal platform work |

## Current shape

- Slice 13 hardened the app with library pagination, rate limiting, route-level
  loading/error/not-found UI, durable enrichment jobs, and component tests.
- Slice 14 deepened the UX with streaming ask, multi-turn ask, streaming reader
  summaries, inline highlight rendering, and library keyboard navigation.
- Remaining backlog is intentionally smaller now: OAuth, email flows, reader
  display settings, browse pages, and richer charts.

## Tech stack

Next.js 16 App Router, React 19, TypeScript, Tailwind v4, shadcn/ui,
PostgreSQL, Drizzle ORM, `postgres.js`, Auth.js v5 credentials/JWT,
OpenAI-compatible AI providers, LangGraph, Readability, and jsdom.

## Quick start

```bash
pnpm install

docker run -d --name articleos-pg \
  -e POSTGRES_USER=articleos \
  -e POSTGRES_PASSWORD=articleos \
  -e POSTGRES_DB=articleos \
  -p 5432:5432 \
  postgres:16-alpine

# create .env.local
# DATABASE_URL="postgres://articleos:articleos@localhost:5432/articleos"
# AUTH_SECRET="<generated-secret>"
# AI_MODEL="qwen2.5:7b"              # optional
# AI_EMBED_MODEL="nomic-embed-text"  # optional
# CRON_SECRET="<random>"             # optional

pnpm db:migrate
pnpm dev
```

Open `http://localhost:3000`, create an account, and save a URL.

## Useful scripts

| Script | Purpose |
|--------|---------|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest |
| `pnpm exec tsc --noEmit` | Typecheck source files |
| `pnpm db:generate` / `pnpm db:migrate` | Drizzle migrations |
| `pnpm exec tsx --env-file=.env.local scripts/verify-slice13.ts` | Use repo slice verifiers where present |

## Documentation map

- [docs/user-guide.md](docs/user-guide.md) - plain-language guide for using the app
- [docs/overview.md](docs/overview.md) - product summary and slice status
- [docs/codebase-guide.md](docs/codebase-guide.md) - repo map for new coding sessions
- [docs/architecture.md](docs/architecture.md) - structure, data flow, and schema
- [docs/setup.md](docs/setup.md) - local environment and AI setup
- [docs/roadmap.md](docs/roadmap.md) - what has shipped by slice
- [docs/backlog.md](docs/backlog.md) - what is still intentionally open
- [docs/features/](docs/features/) - one file per feature surface
- [AGENTS.md](AGENTS.md) - repo-specific AI/contributor instructions

Start with `AGENTS.md`, `docs/overview.md`, `docs/architecture.md`, and
`docs/codebase-guide.md` before implementing new work.

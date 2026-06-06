# ArticleOS

An **AI Information Operating System** — save articles from public sources, read
them in a clean reader, remember how you read, and get personalized, AI-assisted
reading experiences. Local-first AI (Ollama / LM Studio) behind a provider
abstraction, with graceful fallbacks when AI isn't configured.

> **Status:** Slices 1–12 are complete (112 tests passing, lint/typecheck clean,
> production build green). See [`docs/roadmap.md`](docs/roadmap.md).

## What it does

| Capability | Where |
|------------|-------|
| Save a URL → clean, sanitized article (Readability/jsdom) | library form, `/save`, bookmarklet, bulk paste |
| Accounts; private per-user library (Auth.js, email + password) | `/signin`, `/signup`, `/settings` |
| Clean reader; reading-memory (time-on-page, scroll depth); resume; shortcuts | `/read/[id]` |
| Highlights & notes | reader |
| AI summary + tags + category + embedding (LangGraph workflow) | "Analyze with AI" in the reader; auto-runs in the background |
| Personalized "For you" + semantic "Related articles" | library + reader |
| RSS/Atom feeds (subscribe, OPML import/export, scheduled refresh) | `/feeds` |
| Ask your reading (RAG with citations) | `/ask` |
| Reading dashboard (stats, activity, top categories/sources/tags) | `/dashboard` |
| Daily digest | `/digest` |

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui ·
PostgreSQL (local in dev, Neon in prod) · Drizzle ORM (`postgres.js`) ·
Auth.js v5 (Credentials + JWT) · `lib/ai` OpenAI-compatible chat + embeddings
(Ollama / LM Studio / hosted) · LangGraph (`@langchain/langgraph`) · Mozilla
Readability over jsdom. Deploys on Vercel (Fluid Compute; cron via `vercel.json`).

## Quick start

```bash
pnpm install

# 1. Postgres (Docker)
docker run -d --name articleos-pg \
  -e POSTGRES_USER=articleos -e POSTGRES_PASSWORD=articleos -e POSTGRES_DB=articleos \
  -p 5432:5432 postgres:16-alpine
# (later: docker start articleos-pg)

# 2. .env.local — see docs/setup.md for the full list
#   DATABASE_URL="postgres://articleos:articleos@localhost:5432/articleos"
#   AUTH_SECRET="<node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\">"
#   AI_MODEL="gemma4:latest"          # optional; enables AI (Ollama running locally)
#   AI_EMBED_MODEL="nomic-embed-text" # optional; enables embedding-based features
#   CRON_SECRET="<random>"            # optional; protects the feed cron

# 3. Migrate + run
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000, create an account at `/signup`, and save a URL.
Full setup (AI providers, cron, prod/Neon) is in [`docs/setup.md`](docs/setup.md).

## Scripts

| Script | Purpose |
|--------|---------|
| `pnpm dev` / `build` / `start` | Next.js dev / build / serve |
| `pnpm test` | Vitest unit tests |
| `pnpm lint` | ESLint |
| `pnpm db:generate` / `db:migrate` / `db:push` / `db:studio` | Drizzle |
| `pnpm exec tsx --env-file=.env.local scripts/verify-slice{1..12}.ts` | per-slice end-to-end checks |

## Documentation

- [`docs/user-guide.md`](docs/user-guide.md) — **plain-language guide** to using the app (non-technical)
- [`docs/codebase-guide.md`](docs/codebase-guide.md) — **repo & folder structure** to learn the codebase
- [`docs/overview.md`](docs/overview.md) — what the product is and its status
- [`docs/architecture.md`](docs/architecture.md) — structure, stack, data flow, schema
- [`docs/roadmap.md`](docs/roadmap.md) — slices 1–12 (done) and what's next
- [`docs/setup.md`](docs/setup.md) — local + production setup
- [`docs/decisions.md`](docs/decisions.md) — architecture decision records
- [`docs/backlog.md`](docs/backlog.md) — proposed future work
- [`docs/features/`](docs/features/) — one file per feature
- [`AGENTS.md`](AGENTS.md) / [`CLAUDE.md`](CLAUDE.md) — contributor & AI-session guide

> **Contributing note:** this is Next.js 16 (breaking changes vs. older docs) and
> docs-first by convention — see `AGENTS.md` before writing feature code.

# ArticleOS — Setup

## Prerequisites

- Node.js 20+ (developed on Node 24)
- pnpm 11+
- A PostgreSQL database for development. Either:
  - **Docker** (recommended), or
  - a local Postgres install, or
  - a Neon database connection string.

## 1. Install dependencies

```bash
pnpm install
```

## 2. Start a local Postgres (Docker)

```bash
docker run -d --name articleos-pg \
  -e POSTGRES_USER=articleos \
  -e POSTGRES_PASSWORD=articleos \
  -e POSTGRES_DB=articleos \
  -p 5432:5432 \
  postgres:16-alpine
```

Stop/start later with `docker stop articleos-pg` / `docker start articleos-pg`.

## 3. Configure environment

Create `.env.local` in the project root:

```bash
# Local development (Docker Postgres above)
DATABASE_URL="postgres://articleos:articleos@localhost:5432/articleos"

# Auth.js — required. Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
AUTH_SECRET="<your-generated-secret>"
```

In production set `AUTH_SECRET` in the Vercel project (and `DATABASE_URL` to Neon).
`trustHost: true` is set in `auth.ts`, so no `AUTH_TRUST_HOST` env is needed.

### AI (optional — Slice 3)

AI features (article summary) are enabled by setting `AI_MODEL`. Without it they
degrade gracefully (the reader shows a disabled message).

```bash
AI_PROVIDER="ollama"        # ollama (default) | lmstudio | openai
AI_MODEL="gemma4:latest"    # any model your provider has installed
# AI_EMBED_MODEL="nomic-embed-text"  # enables embedding-based recommendations
# AI_BASE_URL=""            # optional; defaults: ollama :11434/v1, lmstudio :1234/v1
# AI_API_KEY=""             # optional; hosted providers only
```

`AI_MODEL` enables summaries; `AI_EMBED_MODEL` enables content-based
recommendations (e.g. `ollama pull nomic-embed-text`). Without an embed model,
recommendations fall back to source affinity + recency. After saving articles,
click **Refresh recommendations** on the library to embed them.

#### Recommended local models

Two things are configured separately: a **chat model** (`AI_MODEL` — used for
summaries, tags, category, Ask, digest) and an **embedding model**
(`AI_EMBED_MODEL` — used for recommendations, "Related", and semantic Ask).
Pull with `ollama pull <name>` (or load the equivalent in LM Studio). Pick a size
your RAM/VRAM can run — bigger = better quality but slower.

**Chat / generation (`AI_MODEL`):**

| Model (Ollama tag) | Size | Notes |
|--------------------|------|-------|
| `qwen2.5:7b` | 7B | **Recommended.** Great instruction-following; reliable at the JSON/short outputs used for tags & classification |
| `llama3.1:8b` | 8B | Strong, well-rounded general model |
| `gemma2:9b` | 9B | High quality; a bit heavier |
| `mistral:7b` | 7B | Solid, lightweight alternative |
| `qwen2.5:3b` / `llama3.2:3b` / `phi3.5` | 3–4B | **Low-RAM / no-GPU** — faster, lower quality (summaries fine; tagging a little noisier) |

**Embeddings (`AI_EMBED_MODEL`):**

| Model (Ollama tag) | Dim | Notes |
|--------------------|-----|-------|
| `nomic-embed-text` | 768 | **Recommended.** Fast, small, great general-purpose retrieval |
| `mxbai-embed-large` | 1024 | Higher quality, larger/slower |
| `bge-m3` | 1024 | Strong, multilingual |
| `all-minilm` | 384 | Tiny/fastest; lowest quality |

> **Good default combo:** `AI_MODEL="qwen2.5:7b"` + `AI_EMBED_MODEL="nomic-embed-text"`.
> Use whatever your machine already has — model names are examples; the app works
> with any model your provider exposes. (Note: chat and embedding models are
> different — don't set `AI_EMBED_MODEL` to a chat model.)

#### If AI isn't configured

AI is **optional** — the app is fully usable without it. With `AI_MODEL` unset:
core features (save, read, highlights, reading memory, search/filter, archive/
star, feeds, dashboard) work normally; **recommendations** fall back to source
affinity + recency; **Related articles** is hidden; **Ask** uses keyword search;
and **Analyze / Ask / Digest overview / Refresh recommendations** show a friendly
"AI not configured" message instead of failing. Turn AI on later and click
**Analyze with AI** / **Refresh recommendations** to backfill.

### RSS / cron (Slice 6)

Subscribe to feeds at `/feeds`. New items are added to your library. A scheduled
refresh runs via Vercel Cron (`vercel.json` → `/api/cron/refresh-feeds`, hourly),
protected by `CRON_SECRET`:

```bash
CRON_SECRET="<random-string>"   # generate: node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

Set the same value in the Vercel project. Trigger it manually with
`curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/refresh-feeds`,
or click **Refresh all** on the Feeds page.

**Ollama:** install from https://ollama.com, run `ollama pull <model>` and ensure
`ollama serve` is running (default port 11434). **LM Studio:** start its local
server (default port 1234) and set `AI_PROVIDER=lmstudio`. Any OpenAI-compatible
endpoint works via `AI_PROVIDER=openai` + `AI_BASE_URL` + `AI_API_KEY`.

In **production (Vercel + Neon)**, set `DATABASE_URL` to the Neon connection
string (use the pooled connection string). The same `postgres` driver works for
both because Vercel Functions run on Fluid Compute (real Node.js, persistent TCP).

`.env.local` is git-ignored. Never commit real connection strings.

## 4. Run database migrations

```bash
pnpm db:generate   # generate SQL from lib/db/schema.ts (after schema changes)
pnpm db:migrate    # apply migrations to DATABASE_URL
```

Useful during development:

```bash
pnpm db:push       # push schema directly without a migration file (dev only)
pnpm db:studio     # open Drizzle Studio to inspect data
```

## 5. Run the app

```bash
pnpm dev
```

Open http://localhost:3000. Paste an article URL into the form to save it, then
click it to read.

## 6. Deploy (Vercel)

1. Create a Neon database (free tier) and copy the pooled connection string.
2. In the Vercel project, set `DATABASE_URL` for Production (and Preview).
3. Run migrations against Neon (`DATABASE_URL=<neon-url> pnpm db:migrate`) or as a
   build/deploy step.
4. Deploy. The Next.js build is standard; no extra configuration is required.

## Scripts reference

| Script | Purpose |
|--------|---------|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | Lint |
| `pnpm db:generate` | Generate Drizzle migration SQL from the schema |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:push` | Push schema directly (dev convenience) |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm test` | Run tests |

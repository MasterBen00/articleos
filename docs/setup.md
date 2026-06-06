# ArticleOS - Setup

## Prerequisites

- Node.js 20+
- pnpm 11+
- PostgreSQL, either local, Docker, or Neon

## 1. Install dependencies

```bash
pnpm install
```

## 2. Start a local Postgres with Docker

```bash
docker run -d --name articleos-pg \
  -e POSTGRES_USER=articleos \
  -e POSTGRES_PASSWORD=articleos \
  -e POSTGRES_DB=articleos \
  -p 5432:5432 \
  postgres:16-alpine
```

Later you can use `docker stop articleos-pg` and `docker start articleos-pg`.

## 3. Configure `.env.local`

Create `.env.local` in the project root:

```bash
DATABASE_URL="postgres://articleos:articleos@localhost:5432/articleos"
AUTH_SECRET="<generated-secret>"
# Optional: comma-separated emails that can access /admin before DB role setup.
ADMIN_EMAILS="you@example.com"
```

Generate `AUTH_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Optional AI configuration

AI is optional. Without it, the app still works for saving, reading, feeds,
highlights, filtering, dashboard basics, and account flows.

```bash
AI_PROVIDER="ollama"                # ollama | lmstudio | openai
AI_MODEL="qwen2.5:7b"               # enables chat/summaries/enrichment/ask/digest
AI_EMBED_MODEL="nomic-embed-text"   # enables embeddings for recommendations/related/semantic retrieval
# AI_BASE_URL=""                     # optional override
# AI_API_KEY=""                      # optional for hosted providers
```

What AI currently powers:

- streaming ask answers
- multi-turn ask context
- streaming reader summaries
- full reader enrich/analyze flow
- recommendations and related articles when embeddings exist
- digest generation
- background enrichment jobs

Recommended default local combo:

```bash
AI_MODEL="qwen2.5:7b"
AI_EMBED_MODEL="nomic-embed-text"
```

### Optional cron configuration

```bash
CRON_SECRET="<random-string>"
```

This protects `/api/cron/refresh-feeds`, which refreshes feeds and drains
pending enrichment jobs.

### Optional save-by-email (Slice 19)

```bash
INGEST_EMAIL_SECRET="<random-string>"
```

Enables the `POST /api/ingest/email` webhook. Wire an inbound-email provider
(SendGrid Inbound Parse, Postmark, or a Cloudflare Email Worker) to forward
parsed messages to that endpoint with the secret in the `x-ingest-secret`
header (or `?secret=`). The sender address must match a registered user; URLs
in the body are saved to that user's library. Without the env var the webhook
returns 503 (feature disabled). Other Capture paths (imports, PDF/EPUB upload,
YouTube transcript) need no configuration — they live on `/save`.

## 4. Run migrations

```bash
pnpm db:migrate
```

When you change schema:

```bash
pnpm db:generate
pnpm db:migrate
```

Useful local helpers:

```bash
pnpm db:push
pnpm db:studio
```

## 5. Run the app

```bash
pnpm dev
```

Open `http://localhost:3000`, create an account, and save a URL.

## 6. Verify the repo

```bash
pnpm lint
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

## 7. Production notes

- The app is designed for Vercel.
- Use a Neon Postgres connection string for production.
- Set `AUTH_SECRET`, `DATABASE_URL`, and any AI env vars in the Vercel project.
- Set `CRON_SECRET` in Vercel if you want scheduled feed refresh and job draining.

## Scripts reference

| Script | Purpose |
|--------|---------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest |
| `pnpm exec tsc --noEmit` | Typecheck source files |
| `pnpm db:generate` | Generate Drizzle migration SQL |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:push` | Push schema directly in dev |
| `pnpm db:studio` | Open Drizzle Studio |

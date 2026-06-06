# ArticleOS — Roadmap

The product is built as a sequence of **slices**. Each slice is independently
useful, fully documented, and built via its own design → implementation cycle.

## Slice 1 — Collect → Read → Remember (COMPLETED)

The minimal end-to-end loop. No AI, no auth, no RSS.

- [x] Design spec approved
- [x] Project docs scaffolded
- [x] Database + Drizzle schema + migration
- [x] Ingestion (URL → Readability → sanitize → store)
- [x] Library UI + add-URL form
- [x] Reader UI + reading-memory tracking
- [x] Tests (15 unit assertions, all passing)
- [x] Verified end-to-end (build, lint, typecheck, live-DB E2E, HTTP 200/404)

Design: `docs/superpowers/specs/2026-06-06-articleos-slice1-design.md`
Verification: `scripts/verify-slice1.ts`

## Slice 2 — Authentication (COMPLETED)

- [x] Auth.js v5 email/password login (Credentials + JWT, bcryptjs)
- [x] `users` table; `articles.user_id` + per-user unique constraint
- [x] Protected `(app)` route group; public `(auth)` signin/signup
- [x] All queries/actions scoped to the signed-in user
- [x] Tests + e2e (cross-user isolation) + full HTTP login flow verified

Design: `docs/superpowers/specs/2026-06-06-articleos-slice2-auth-design.md`
Verification: `scripts/verify-slice2.ts`

## Slice 3 — AI provider abstraction + first AI feature (COMPLETED)

- [x] `lib/ai/` provider-agnostic interface
- [x] OpenAI-compatible adapter (covers Ollama, LM Studio, hosted/gateway)
- [x] Env-driven config; graceful when AI is absent
- [x] First feature: on-demand, persisted article **summary** in the reader
- [x] Unit tests + mock-server e2e + verified against a real local Ollama model

Design: `docs/superpowers/specs/2026-06-06-articleos-slice3-ai-design.md`
Verification: `scripts/verify-slice3.ts`

## Slice 4 — Reading-behavior memory (COMPLETED)

- [x] Active time-on-page + max scroll depth captured per user/article
- [x] Visibility/focus-aware client tracker; clamped, auth-scoped server action
- [x] Derived Unread / Reading / Read status shown in the library
- [x] Unit tests + e2e (accumulation, clamping, scoping) + HTTP smoke

Design: `docs/superpowers/specs/2026-06-06-articleos-slice4-reading-memory-design.md`
Verification: `scripts/verify-slice4.ts`

## Slice 5 — Personalization / recommendations (COMPLETED)

- [x] Embeddings via the AI abstraction (`/v1/embeddings`), stored as jsonb
- [x] Ranking: content similarity (taste profile) + source affinity + recency
- [x] "For you": Continue reading + Recommended, with reasons
- [x] On-demand embedding backfill; graceful heuristic fallback
- [x] Unit tests + mock-embeddings e2e + HTTP smoke

Design: `docs/superpowers/specs/2026-06-06-articleos-slice5-recommendations-design.md`
Verification: `scripts/verify-slice5.ts`

## Slice 6 — RSS + scheduled ingestion (COMPLETED)

- [x] RSS/Atom feed subscriptions (`rss-parser`), per user
- [x] New items added as articles (deduped, sanitized, linked by `feed_id`)
- [x] Manual refresh + `CRON_SECRET`-protected cron route + `vercel.json` schedule
- [x] Feeds management UI + header link; unsubscribe keeps articles
- [x] Unit tests + e2e (idempotency, scoping, unsubscribe) + cron/HTTP checks

Design: `docs/superpowers/specs/2026-06-06-articleos-slice6-rss-design.md`
Verification: `scripts/verify-slice6.ts`

## Slice 7 — LangGraph workflows (COMPLETED)

- [x] `@langchain/langgraph` StateGraph: summarize → tag → classify → embed
- [x] Nodes call the `lib/ai` abstraction; best-effort + idempotent
- [x] Tags + category persisted; "AI insights" panel in the reader; card badges
- [x] Unit tests + e2e running the real compiled graph (mock + real Ollama)

Design: `docs/superpowers/specs/2026-06-06-articleos-slice7-langgraph-design.md`
Verification: `scripts/verify-slice7.ts`

---

**All seven planned slices are complete.** The product realizes the full loop:
collect (manual + RSS) → read → remember → personalize, with an AI enrichment
workflow on top.

## Beyond the roadmap

### Slice 8 — Library Power Tools (COMPLETED)

- [x] Delete / archive / star / mark read-unread
- [x] Search + filters (status/category/tag/view) + sort (URL-driven)
- [x] Semantic "Related articles" in the reader (embeddings)
- [x] Overview band (stats) + dark-mode toggle

Design: `docs/superpowers/specs/2026-06-06-articleos-slice8-library-power-tools-design.md`
Verification: `scripts/verify-slice8.ts`

### Slice 9 — Ambient AI (COMPLETED)

- [x] Auto-enrich on ingestion (manual + RSS) via `after()`, non-blocking
- [x] Pending "queue" = `enriched_at IS NULL`; self-healing; cron catch-up
- [x] `/digest` page with on-demand AI overview of recent unread items

Design: `docs/superpowers/specs/2026-06-06-articleos-slice9-ambient-ai-design.md`
Verification: `scripts/verify-slice9.ts`

### Slice 10 — Reading Studio (COMPLETED)

- [x] Highlights & notes (capture by selection; panel to edit/delete)
- [x] Resume to the furthest scroll on reopen
- [x] Reader keyboard shortcuts (u/Esc/s/e); `/` focuses library search

Design: `docs/superpowers/specs/2026-06-06-articleos-slice10-reading-studio-design.md`
Verification: `scripts/verify-slice10.ts`

### Slice 11 — Account & Discovery (COMPLETED, OAuth deferred)

- [x] Settings: change name, change password, delete account (cascade)
- [x] Quick-save: bookmarklet + `/save?url=` + bulk paste
- [x] Feeds: OPML import/export, error surfacing, content-less full extraction
- [ ] OAuth — deferred (needs external provider credentials)

Design: `docs/superpowers/specs/2026-06-06-articleos-slice11-account-discovery-design.md`
Verification: `scripts/verify-slice11.ts`

### Slice 12 — Ask Your Reading + Dashboard (COMPLETED)

- [x] RAG: ask questions answered from your library with citations (embedding
      retrieval + keyword fallback)
- [x] Dashboard: stats, 14-day activity, top categories/sources/tags

Design: `docs/superpowers/specs/2026-06-06-articleos-slice12-ask-and-dashboard-design.md`
Verification: `scripts/verify-slice12.ts`

### Still proposed

Next up in **`docs/backlog.md`**: **Slice 13 — Production Hardening** (pagination,
rate limiting, loading/error UI, component tests, durable job queue) and
**Slice 14 — Feature Depth** (streaming AI, multi-turn chat, inline highlights,
library keyboard nav). Credential-dependent items (OAuth, email) and the
Vercel/Neon deploy are out of scope for now.

## Guiding principles

- MVP first; ship the thinnest useful slice.
- Document before implementing; update docs after.
- Keep units small and replaceable.
- Defer AI/provider complexity behind a stable interface.

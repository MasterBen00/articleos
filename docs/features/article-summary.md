# Article Summary

## Status

Completed (Slice 3)

## Purpose

The first AI feature: a concise, AI-generated summary of an article, shown in the
reader. Generated on demand and persisted so it's produced once.

## Requirements

- A button in the reader to generate a summary when none exists.
- Persist the summary (and which model produced it) on the article.
- Show the stored summary at the top of the reader on subsequent visits.
- Per-user scoped (only the owner can summarize their article).
- Never block reading; degrade gracefully when AI is offline/unconfigured.

## Technical Design

- **`lib/ai/summarize.ts`** — `buildSummaryMessages()` (system prompt + title +
  body), `truncateForModel()` (caps text at ~12k chars on a word boundary for
  small local contexts), `summarizeArticle(provider, article)`.
- **`lib/ai/actions.ts`** — `generateSummaryAction(_prev, articleId)`:
  `auth()` → `getAIProvider()` (friendly error if null) → load article scoped to
  user → `summarizeArticle` → persist `summary` / `summaryModel` / `summarizedAt`
  → `revalidatePath('/read/[id]')`. Returns `{ ok, summary }` or `{ ok:false, error }`.
- **`app/(app)/read/[id]/summary.tsx`** — client component: renders the stored
  summary in a card, or a "Generate AI summary" button (`useActionState`) with
  pending/error states.
- **`app/(app)/read/[id]/page.tsx`** — renders `<ArticleSummary>` above the body.

## Completed Work

- On-demand generation + persistence + reader display.
- Graceful "AI not configured" / provider-error handling.
- E2E (`scripts/verify-slice3.ts`): summary persists on the owner's article,
  records the model, and a non-owner cannot summarize it (0 rows).
- Verified end-to-end with a real Ollama model.

## Remaining Work

- None for Slice 3.

## Database Changes

`articles`: added `summary text`, `summary_model text`, `summarized_at timestamptz`
(all nullable). Migration `drizzle/0002_slippery_winter_soldier.sql`.

## API Changes

- Server Action: `generateSummaryAction(prev, articleId)` (`lib/ai/actions.ts`).

## Files Created / Modified

- Created: `lib/ai/summarize.ts`, `lib/ai/actions.ts`,
  `app/(app)/read/[id]/summary.tsx`, `lib/ai/summarize.test.ts`,
  `scripts/verify-slice3.ts`
- Modified: `lib/db/schema.ts`, `app/(app)/read/[id]/page.tsx`, `.env.local`

## Known Issues

- No "regenerate" button yet (summary is generated once; would need a small UI
  affordance to redo it).

## Future Improvements

- Regenerate / edit summary; choose length.
- Auto-summarize on ingestion (background) once a queue exists.
- Auto-tagging (structured output) as the next AI feature.

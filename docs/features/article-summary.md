# Article Summary

## Status

Completed (Slices 3 and 14)

## Purpose

Provide a concise AI-generated summary of an article in the reader. Summaries can
be generated on demand, streamed live, and persisted for later visits.

## Requirements

- Generate a summary when none exists.
- Stream live summary tokens in the reader.
- Choose brief, detailed, or ELI5 summary style for streamed summaries.
- Persist the finished summary and which model produced it.
- Show the stored summary on later visits.
- Stay per-user scoped and degrade gracefully when AI is unavailable.

## Technical Design

- **`lib/ai/summarize.ts`** - summary prompt construction, style prompts, and
  text truncation.
- **`app/api/summary/stream/route.ts`** - auth + rate-limit protected SSE route:
  load owned article, stream tokens from `provider.completeStream(...)`, then
  persist `summary`, `summaryModel`, and `summarizedAt`.
- **`app/(app)/read/[id]/insights.tsx`** - renders stored summary, streams live
  re-summaries, and still exposes the broader enrich/re-analyze action.

## Completed Work

- On-demand generation + persistence.
- Reader display.
- Live streaming summary generation in the reader.
- Adjustable summary style selector: brief persists as the canonical article
  summary; detailed and ELI5 stream as alternate reader views.
- Graceful configuration/provider failure handling.

## Remaining Work

No required work for the shipped scope.

## API Changes

- Route Handler: `POST /api/summary/stream`
- Existing summary/enrich actions remain available for non-streaming workflows.

## Known Issues

- Streaming summaries depend on the configured provider supporting OpenAI-style
  token streaming.

## Future Improvements

- Edit summary
- Auto-summarize on ingestion once background strategy allows it

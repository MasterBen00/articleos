# Feature Depth

## Status

Completed

## Goal

Deepen the already-built product surfaces rather than add brand-new domains.

Slice 14 covers:

- Streaming AI responses in `/ask`
- Multi-turn chat in `/ask`
- Streaming reader summaries
- Inline highlight rendering in the reader
- Library keyboard navigation

## Scope

### Included

- A streaming-capable AI provider interface
- Route-handler streaming endpoints for ask and summary flows
- Client-side multi-turn chat state that carries conversation context between turns
- Inline highlight marks rendered back into article content
- `j` / `k` / `Enter` navigation on the library page

### Excluded

- OAuth and email-based auth work
- Persisted chat history in the database
- Reader font-size and width settings
- Tag/category browse pages

## Design

### Streaming

Use Route Handlers plus the Web Streams API. This fits Next.js 16 well, keeps
the app Router-native, and avoids trying to bend Server Actions into token
streaming.

### Multi-turn chat

Keep the conversation session-local in the client for now. This matches the
existing lightweight RAG surface while still delivering useful follow-up
questions. Retrieval uses the recent conversation as extra context.

### Inline highlights

Reuse the existing `highlights` table and quote-based storage. Inline rendering
re-applies highlights by matching saved quotes back into sanitized article text.
This is less precise than true DOM-range serialization, but it is the safest
upgrade over the current panel-only approach.

### Library keyboard navigation

Implement a small client-side coordinator that focuses article links, ignores
typing contexts, and supports:

- `j` / `k` to move
- `Enter` to open the focused article

## Verification

- Component and unit coverage for streaming UI, prompt history, inline highlight
  matching, and keyboard navigation
- `pnpm lint`
- `pnpm test`
- `pnpm exec tsc --noEmit`
- `pnpm build`

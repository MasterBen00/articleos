# Ask Your Reading (RAG)

## Status

Completed (Slice 12)

## Purpose

Ask natural-language questions and get answers grounded in the user's saved
library, with citations to the source articles.

## Requirements

- Retrieve the most relevant saved articles for a question.
- Answer using only those sources; cite them; say so when nothing matches.
- Work with embeddings when available; degrade to keyword search otherwise.
- Per-user scoped; AI failures handled gracefully.

## Technical Design

- **`lib/chat/prompt.ts`** — `buildChatPrompt(question, contexts)` (pure):
  system prompt instructs "answer from sources only, cite as [n]"; user message
  lists numbered `[n] Title (source): snippet`.
- **`lib/chat/retrieve.ts`** — `retrieveContext(userId, query, k=5)`: embed the
  query (reusing `getEmbedder` + `cosineSimilarity`) and rank the user's embedded
  articles; if no embed model (or embedding fails), fall back to an ILIKE keyword
  match over title/summary/text. Snippet = summary or truncated text.
- **`lib/chat/actions.ts`** — `askLibraryAction`: auth → provider check →
  retrieve → (no matches ⇒ friendly "nothing found") → `provider.complete` →
  `{ answer, sources }`.
- **UI** — `app/(app)/ask/{page,ask-chat.tsx}`: a question box; answers and cited
  sources (links to the reader) accumulate as a session Q&A list (client state,
  not persisted). "Ask" header link.

## Completed Work

- Embedding + keyword retrieval; cited answers; session Q&A UI.
- Unit: `lib/chat/prompt.test.ts`.
- E2E (`scripts/verify-slice12.ts`): on-topic article ranks first; keyword
  fallback works without an embedder; per-user scoping.

## Remaining Work

None for Slice 12 (multi-turn memory / persistence is future work).

## Database Changes

None (chat is not persisted).

## API Changes

- Server Action: `askLibraryAction(prev, formData)`.

## Files Created / Modified

- Created: `lib/chat/{prompt,retrieve,actions}.ts`, `lib/chat/prompt.test.ts`,
  `app/(app)/ask/{page,ask-chat}.tsx`, `scripts/verify-slice12.ts`
- Modified: `app/(app)/layout.tsx` (Ask link)

## Known Issues

- Single-turn (no conversational memory across questions).
- Answer quality depends on the local model and whether articles are embedded.

## Future Improvements

- Multi-turn memory; streaming answers; re-ranking; in-reader citation jumps.

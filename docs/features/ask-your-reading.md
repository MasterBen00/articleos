# Ask Your Reading (RAG)

## Status

Completed (Slices 12 and 14)

## Purpose

Ask natural-language questions and get answers grounded in the user's saved
library, with citations to the source articles.

## Requirements

- Retrieve the most relevant saved articles for a question.
- Answer using only those sources; cite them; say so when nothing matches.
- Work with embeddings when available; degrade to keyword search otherwise.
- Support conversational follow-up questions during the current session.
- Stream answers so the UI responds before the full completion finishes.
- Ask over highlights or article notes.
- Scope retrieval by collection, tag, category, or source.
- Stay per-user scoped and handle AI failures gracefully.

## Technical Design

- **`lib/chat/prompt.ts`** - `buildChatPrompt(question, contexts, history)`:
  keeps answers source-grounded while including prior Q&A for follow-ups.
- **`lib/chat/retrieve.ts`** - `retrieveContext(userId, query, k=5, history, scope)`:
  embed the current question plus recent conversation context and rank the
  user's articles; if no embed model (or embedding fails), fall back to keyword
  search over title, summary, notes, and text. Highlight and note modes use
  their own owner-scoped retrieval paths.
- **`app/api/ask/stream/route.ts`** - auth + rate-limit protected SSE endpoint:
  retrieve contexts, emit `sources`, stream answer tokens, then emit `done` or
  `error`.
- **UI** - `app/(app)/ask/{page,ask-chat.tsx}`: session-local multi-turn state,
  streaming tokens, and cited article links.

## Completed Work

- Embedding + keyword retrieval.
- Streaming cited answers.
- Multi-turn session chat in the `/ask` UI.
- Retrieval mode and facet controls for library/highlights/notes and
  collection/tag/category/source scopes.
- Unit/component coverage for prompt history and streaming UI behavior.

## Remaining Work

No required work for the shipped scope.

## Database Changes

None (chat is not persisted).

## API Changes

- Route Handler: `POST /api/ask/stream`
- Legacy fallback remains in `askLibraryAction(prev, formData)`.

## Files Created / Modified

- Created: `app/api/ask/stream/route.ts`
- Modified: `lib/chat/{prompt,retrieve}.ts`, `app/(app)/ask/ask-chat.tsx`,
  `lib/streaming/{sse,client}.ts`, prompt/UI tests

## Known Issues

- Answer quality depends on the configured model and whether articles are embedded.

## Future Improvements

- Retrieval re-ranking
- In-reader citation jumps

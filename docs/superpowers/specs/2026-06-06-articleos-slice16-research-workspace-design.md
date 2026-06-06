# Slice 16 Design - Research Workspace

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #3 and #4. Ask conversations vanish on refresh and highlights are
trapped per-article. This slice turns ArticleOS into a place you can return to:
saved conversations and a library-wide highlight workspace.

## Scope

1. **Persistent Ask history** — conversations and their turns are stored in the
   database; users can reopen, continue, rename, and delete past chats.
2. **Highlight workspace** — highlight colors, a library-wide `/highlights`
   view, and export of highlights/notes as Markdown and CSV.

## Decisions

### 1. Persist conversations server-side (reverses ADR-0031/0034)

Add `conversations` and `chat_messages` tables. The streaming route creates the
conversation on the first turn, persists the user message before streaming, and
persists the assistant message (with cited sources) on completion. See ADR-0037.

Multi-turn history is reconstructed **from stored messages** keyed by
`conversationId`, not from client-sent history, so reopened conversations
continue correctly and the server does not trust the client for context.

### 2. Conversation id flows over SSE

The route emits a `meta` event carrying `conversationId` and `title` before the
first token. A brand-new chat thus learns its id mid-stream; the client updates
the URL to `/ask?c=<id>` without a reload.

### 3. Highlight colors are an enumerated, validated column

Add `highlights.color` (default "yellow") with a small enumerated palette
validated server-side, mirroring the reader-preferences approach. Inline marks
and the panel render the chosen color.

### 4. Export is pure formatting

`lib/highlights/export.ts` turns highlight rows into Markdown and CSV strings
(pure, unit-tested). A route handler streams the file with download headers.

## Non-goals

- Conversation search or folders
- Sharing conversations between users
- Rich-text notes or highlight tagging

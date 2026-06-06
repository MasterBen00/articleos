# Persistent Ask History

## Status

Completed

## Goal

Keep "Ask your reading" conversations so users can reopen, continue, rename, and
delete past chats instead of losing them on refresh.

## Scope

### Included

- `conversations` + `chat_messages` tables (per user)
- Streaming ask route persists the user turn, then the assistant turn + sources
- A conversation list on `/ask` with new / open / rename / delete
- Reopening a conversation (`/ask?c=<id>`) loads its turns and continues it
- Server reconstructs multi-turn context from stored messages

### Excluded

- Conversation search, folders, or sharing
- Renaming via AI-generated titles (title is derived from the first question)

## Design

### Storage

`lib/chat/conversations.ts` owns conversation/message CRUD:
`createConversation`, `listConversations`, `getConversationWithMessages`,
`appendMessage`, `getConversationHistory`, `renameConversation`,
`deleteConversation`. All are user-scoped. `deriveConversationTitle` (pure,
unit-tested) makes a short title from the first question.

### Streaming flow

`POST /api/ask/stream` accepts `{ question, conversationId? }`. It creates the
conversation when absent, persists the user message, emits a `meta` SSE event
with `conversationId` + `title`, streams tokens, and on `done` persists the
assistant message with its cited sources. History for retrieval and prompting is
loaded from the stored messages.

### UI

`/ask` is a server component that lists conversations and, when `?c=<id>` is
present, loads that conversation's turns as the chat's initial state. `AskChat`
sends `conversationId`, handles the `meta` event to adopt a new id and update the
URL, and renders past turns. Rename/delete use Server Actions in
`lib/chat/conversation-actions.ts`.

## Verification

- Unit tests for `deriveConversationTitle`
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

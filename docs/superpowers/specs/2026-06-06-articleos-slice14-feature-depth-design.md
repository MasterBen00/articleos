# Slice 14 Design - Feature Depth

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

After Slice 13, the remaining work is mostly user-experience depth:

- AI responses still block until completion
- `/ask` is still single-turn
- highlights still live only in the panel
- the library has no keyboard-driven navigation

These are all high-signal refinements to existing surfaces.

## Decisions

### 1. Stream through Route Handlers

Use App Router Route Handlers and Web Streams for `/ask` and summary generation.
This keeps the server surface explicit and works cleanly with token-by-token UI.

### 2. Keep multi-turn chat client-session scoped

Do not add chat tables yet. Conversation state lives in the client and is sent
with each follow-up request. This is the lowest-risk implementation that still
delivers real multi-turn behavior.

### 3. Retrieve with conversation-aware context

Use recent questions and answers to enrich retrieval for follow-ups so that
elliptical prompts such as "what about the second one?" have useful context.

### 4. Reapply highlights by quote matching

Inline marks are rendered by matching saved quotes back into the article DOM
after sanitized HTML is mounted. This avoids schema changes while delivering the
main visual upgrade.

### 5. Keyboard navigation stays additive

Library keyboard navigation should not replace pointer or tab navigation. It
should ignore typing targets and simply provide efficient movement and opening.

## Non-goals

- Persisted chat threads
- OAuth or email flows
- Reader typography settings
- Tag/category browse pages

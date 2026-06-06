# ArticleOS — Slice 3 Design (AI Provider Abstraction + Auto-Summary)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "build slice 3 fully, don't ask")

## Goal

Introduce a provider-agnostic AI layer (local models first) and ship the first
AI feature: an on-demand, persisted article **summary**.

## Decisions (autonomous, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| Abstraction | Our own thin `lib/ai` interface | The project asks us to build a provider abstraction; keeps the app decoupled from any SDK |
| Transport | One **OpenAI-compatible** adapter (`/v1/chat/completions`) | Ollama, LM Studio, and most hosted providers / Vercel AI Gateway all speak it — one adapter covers them via config |
| Dependencies | **None added** (use `fetch`) | Minimal, zero budget, avoids overengineering. ~1 small file |
| Providers | `ollama` (default `http://localhost:11434/v1`), `lmstudio` (`http://localhost:1234/v1`), `openai` (requires base URL) | Local-first; selected by env |
| Configured? | True iff `AI_MODEL` is set | App runs fine with AI absent; features degrade gracefully |
| First feature | **Auto-summary**, on-demand (button) + persisted | Doesn't block ingestion or break when no model runs; cached after first generation |
| Structured output (tags) | Deferred | Summary (plain text) is enough to prove the layer and deliver value (YAGNI) |
| Streaming | Deferred | Non-streaming `complete()` keeps the MVP simple |

## Architecture

```
lib/ai/
  types.ts            ChatMessage, AIProvider interface, CompleteOptions
  errors.ts           AIError (configuration vs. request failures)
  openai-compatible.ts  Adapter: POST {baseUrl}/chat/completions
  config.ts           provider defaults + getAIProvider() + isAIConfigured()
  summarize.ts        buildSummaryMessages(), summarizeArticle() (truncates text)
  actions.ts          generateSummaryAction(articleId) — auth-scoped server action

app/(app)/read/[id]/summary.tsx   Client: shows summary, or a "Generate summary"
                                   button (useActionState) when absent / on error
app/(app)/read/[id]/page.tsx      Renders the summary section
```

### AIProvider interface

```ts
interface AIProvider {
  readonly name: string;       // "ollama" | "lmstudio" | "openai"
  readonly model: string;
  complete(messages: ChatMessage[], opts?: CompleteOptions): Promise<string>;
}
```

`getAIProvider()` returns a configured provider or `null` (unconfigured).
The adapter does a timed `fetch` to `{baseUrl}/chat/completions`, sends
`{ model, messages, temperature, stream: false }`, optional `Authorization`
bearer, and returns `choices[0].message.content`. Errors → `AIError`.

## Environment

```
AI_PROVIDER=ollama            # ollama | lmstudio | openai  (default: ollama)
AI_BASE_URL=                  # optional; defaults per provider
AI_MODEL=llama3.2             # REQUIRED to enable AI features
AI_API_KEY=                   # optional (Ollama/LM Studio ignore it)
```

## Feature flow (summary)

1. Reader shows `article.summary` if present.
2. Otherwise a "Generate summary" button calls `generateSummaryAction(id)`.
3. The action: `auth()` → load article scoped to user → if `!isAIConfigured()`
   return a friendly error → `summarizeArticle()` → persist `summary`,
   `summaryModel`, `summarizedAt` → `revalidatePath` the reader.
4. Errors (AI offline/misconfigured) return a message; reading is never blocked.

## Database changes

`articles`: add `summary text`, `summary_model text`, `summarized_at timestamptz`
(all nullable). Migration via drizzle-kit.

## Testing

- Unit (`fetch` stubbed): adapter sends correct request shape & parses response;
  adapter raises `AIError` on non-200 / bad body.
- Unit: `getAIProvider()` returns null when unconfigured; correct base URL per
  provider; `isAIConfigured()` logic.
- Unit: `buildSummaryMessages()` includes title + truncates long text.
- E2E (`scripts/verify-slice3.ts`): start a mock OpenAI-compatible HTTP server,
  point `AI_BASE_URL` at it, run provider.complete + summarizeArticle, persist,
  confirm `getArticle` shows the summary, and confirm the summary action's
  scoping (a user cannot summarize another user's article).

> A real local model is not available in CI/this environment, so the mock server
> proves the full path deterministically. If `AI_MODEL` + a running Ollama exist
> locally, the same code path works against the real model.

## Out of scope (Slice 3)

Auto-tagging / structured output, streaming, embeddings, recommendations,
multiple simultaneous providers, summary regeneration UI, prompt customization.

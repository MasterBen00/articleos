# AI Provider Abstraction

## Status

Completed (Slice 3)

## Purpose

A provider-agnostic seam for AI so the rest of the app never depends on a specific
model or vendor. Local models first (Ollama / LM Studio); hosted providers and
Vercel AI Gateway can slot in later without touching feature code.

## Requirements

- One stable interface (`AIProvider`) used by all AI features.
- Work with Ollama and LM Studio out of the box; allow other OpenAI-compatible
  endpoints via config.
- Configurable entirely via environment variables.
- Degrade gracefully when AI is not configured (return null, never crash).
- Clear, typed errors distinguishing "not configured" from "request failed".

## Technical Design

- **`lib/ai/types.ts`** — `ChatMessage`, `CompleteOptions`, and the `AIProvider`
  interface (`name`, `model`, `complete(messages, opts)`).
- **`lib/ai/openai-compatible.ts`** — `OpenAICompatibleProvider`: POSTs to
  `{baseUrl}/chat/completions` with `{ model, messages, temperature, stream:false }`,
  optional `Authorization: Bearer`, timeout via `AbortController`. Parses
  `choices[0].message.content`. One adapter covers Ollama, LM Studio, OpenAI, and
  gateways because they all speak this protocol.
- **`lib/ai/config.ts`** — `getAIProvider(env?)` builds the provider from env or
  returns `null`; `isAIConfigured(env?)`. Provider defaults:
  ollama `http://localhost:11434/v1`, lmstudio `http://localhost:1234/v1`,
  openai `https://api.openai.com/v1`.
- **`lib/ai/errors.ts`** — `AIError` with `kind: "config" | "request"`.

### Configuration

| Env var | Required | Notes |
|---------|----------|-------|
| `AI_MODEL` | yes (to enable) | e.g. `gemma4:latest`; absence = AI disabled |
| `AI_PROVIDER` | no | `ollama` (default) \| `lmstudio` \| `openai` |
| `AI_BASE_URL` | no | overrides the provider default |
| `AI_API_KEY` | no | hosted providers only |

## Completed Work

- Interface + OpenAI-compatible adapter + env-driven factory + typed errors.
- Unit tests (`openai-compatible.test.ts`, `config.test.ts`) with stubbed `fetch`.
- E2E via a mock OpenAI-compatible server (`scripts/verify-slice3.ts`).
- **Verified against a real local Ollama model** (`gemma4:latest`) producing a
  clean summary through this abstraction.

## Remaining Work

- None for Slice 3.

## Database Changes

None (the abstraction itself is stateless).

## API Changes

- New module `lib/ai/*`. Consumed first by the Article Summary feature.

## Files Created / Modified

- Created: `lib/ai/{types,errors,openai-compatible,config}.ts` and their tests.

## Known Issues

- Non-streaming only (responses arrive whole). Fine for summaries.

## Future Improvements

- Streaming (`completeStream`), embeddings (`embed`), structured output helper.
- Add hosted providers / Vercel AI Gateway via the same interface.
- Per-feature model selection.

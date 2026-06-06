# Research Operations & Knowledge Workspace

## Status

Completed

## Goal

Make the app easier to operate and turn generated knowledge into durable,
shareable work products.

## Included

- `/jobs`: queue counts, recent jobs, failed-job retry, stale-job rescue, and due
  job draining.
- Saved Compose documents: generated `/compose` output can be saved, edited, and
  versioned.
- Public composition shares: saved compositions can create/revoke public links at
  `/share/compose/[token]`.
- Ask scopes: Ask can retrieve from the library, highlights, or notes, and scope
  by collection, tag, category, or source.
- Connections workspace: `/connections` has filters, relationship explanations,
  a graph visualization, and cluster-to-collection creation.

## Design

- `compose_documents` stores the current editable composition; `compose_versions`
  stores immutable snapshots.
- Compose document actions live in `lib/compose/document-actions.ts`; read models
  live in `lib/compose/documents.ts`.
- Job observability uses `lib/jobs/queries.ts` and `lib/jobs/actions.ts`, reusing
  the existing worker and stale-lock rescue helpers.
- Ask scopes are enforced in `app/api/ask/stream/route.ts` and
  `lib/chat/retrieve.ts`; the client controls only send filters.
- `lib/connections/graph.ts` returns nodes, edges, similarity scores, and simple
  explanations. `lib/connections/actions.ts` saves the visible cluster into a
  collection.

## Verification

- `pnpm lint`
- `pnpm exec tsc --noEmit`
- `pnpm test`
- `pnpm build`

# Writing & Output

## Status

Completed

## Goal

Turn saved reading into new output: outlines, multi-article topic syntheses, and
side-by-side comparisons.

## Scope

### Included

- `/compose` workspace: pick articles from the library, choose an action
- Actions: outline, synthesis (topic summary across articles), compare
- AI-generated Markdown output via the existing provider
- Save generated output as editable documents
- Version history for saved documents
- Public share links for saved compositions

### Excluded

- Collaborative editing

## Design

`lib/compose/prompt.ts` (pure, unit-tested) builds the three prompts from the
selected articles' text. `composeAction(kind, articleIds)` (Server Action)
loads the user's selected articles, builds the prompt, and calls
`provider.complete`. The `/compose` page is a multi-select over the library with
the three action buttons and an output panel. Generated output can be saved to
`compose_documents`, edited at `/compose/[id]`, snapshotted into
`compose_versions`, and shared at `/share/compose/[token]`.

## Verification

- Unit tests for the prompt builders
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

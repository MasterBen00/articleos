# Recommendation Feedback

## Status

Completed

## Goal

Let users steer "For you" with quick feedback that improves future ranking.

## Scope

### Included

- "More like this", "Less like this", "Not interested" on recommendation cards
- `articles.recFeedback` column (`more` | `less` | `hidden` | null)
- Recommender excludes `hidden`/`less`, boosts `more` into the taste profile

### Excluded

- ML re-ranking; feedback is a transparent boost/exclude
- Undo UI beyond re-selecting a different signal

## Design

`lib/recommend/score.ts` adds pure helpers `isFeedbackExcluded(feedback)` and
`feedbackBoost(feedback)` (unit-tested). `getRecommendations` reads `recFeedback`,
drops excluded candidates, and folds `more` articles into the engaged vectors and
source affinity with the boost weight even if unopened. `setRecFeedbackAction`
(Server Action) writes the value and revalidates the library. A small client
component renders the three buttons on each `RecRow`.

## Verification

- Unit tests for the feedback helpers
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

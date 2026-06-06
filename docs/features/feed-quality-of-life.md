# Feed Quality-of-Life

## Status

Completed

## Goal

Give feeds simple controls so noisy sources don't flood the library.

## Scope

### Included

- Per-feed mute (stop importing without unsubscribing)
- Keyword include/exclude save rules matched against item titles
- A feed-centric library view (`/?feed=<id>`) reusing existing status filters

### Excluded

- Regex or body-level rules (title keyword match is enough for now)
- Per-feed schedules

## Design

`feeds.isMuted`, `feeds.includeKeywords`, `feeds.excludeKeywords` are added to
the schema. `lib/feeds/rules.ts` (pure, unit-tested) provides `parseKeywords`
and `matchesFeedRules(title, { include, exclude })`. `refreshFeed` returns early
for muted feeds and filters parsed items through the rules before insert. Feed
Server Actions (`toggleFeedMuteAction`, `updateFeedRulesAction`) manage the
settings; the `/feeds` page exposes a mute toggle, a rules editor, and a link to
the feed's articles. A new `feed` library filter narrows the library to one feed.

## Verification

- Unit tests for `parseKeywords` and `matchesFeedRules`
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

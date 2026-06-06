# Slice 17 Design - Smarter Curation

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #5, #6, #7. The digest is fixed (recent unread, 7 days), the
recommender has no feedback loop, and feeds are all-or-nothing. This slice makes
curation controllable.

## Scope

1. **Digest upgrades** — scope the digest by tag/category/source, day window,
   and read-scope (unread / favorites / all).
2. **Recommendation feedback** — "more like this", "less like this", and
   "not interested" on recommendation cards, feeding ranking.
3. **Feed quality-of-life** — per-feed mute, keyword include/exclude save rules,
   and a feed-centric library view.

## Decisions

### 1. Digest filters are URL-driven and pure-parsed

`lib/digest/filters.ts` parses search params into a typed `DigestFilters`
(unit-tested); `getRecentForDigest` applies them. The AI-overview action binds
the active filters so the summary matches the on-screen list.

### 2. Recommendation feedback is one nullable column

`articles.recFeedback` holds `more` | `less` | `hidden` | null. The recommender
excludes `hidden`/`less` from candidates and folds `more` articles into the
taste profile with a boost. Pure helpers in `score.ts` decide exclusion and
boost weight (unit-tested). A Server Action sets the value. See ADR-0038.

### 3. Feed rules are stored on the feed and applied at refresh

`feeds.isMuted` skips refresh entirely. `feeds.includeKeywords` /
`feeds.excludeKeywords` (comma-separated) are matched against item titles by a
pure `matchesFeedRules` helper (unit-tested) before insert. A new `feed` library
filter (`/?feed=<id>`) gives a feed-centric, status-filterable view.

## Non-goals

- ML-driven ranking; feedback is a simple, explainable boost/exclude
- Regex/body-level feed rules (title keyword match is enough for the MVP)
- Scheduled or emailed digests (still on-demand)

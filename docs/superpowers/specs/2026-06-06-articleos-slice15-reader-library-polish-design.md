# Slice 15 Design - Reader & Library Polish

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #1 and #2. The reader is fixed-width with fixed typography, and
tags/categories/sources can only be reached by guessing URL filters. This slice
makes reading comfortable and the library browsable.

## Scope

1. **Reader settings** — per-user font size, line height, and column width,
   applied in the reader and persisted in the database.
2. **Browse pages** — dedicated pages that list the tags, categories, and
   sources present in the user's library, each linking into the existing
   filtered library views.

## Decisions

### 1. Persist reader preferences in the DB, apply server-side

The reader page is already `force-dynamic` and server-rendered per request, so
preferences are read on the server and applied as inline CSS variables on the
article container. This means **no flash and cross-device consistency** without
the localStorage no-flash dance the theme toggle needs (the theme is global and
toggled instantly client-side; reader prefs are scoped to one server-rendered
page). See ADR-0036.

Preferences live in a dedicated `user_preferences` table (one row per user)
rather than columns on `users`, keeping the identity table focused and leaving
room for future preferences.

### 2. Typography via CSS variables on `.article-content`

`.article-content` reads `--reader-font-size` and `--reader-line-height` with
the current values as fallbacks, so the default rendering is unchanged. Column
width is applied as a `max-width` on the reader `<main>`.

Preference values are **enumerated** (small/medium/large/x-large, etc.), not
free pixels — simpler UI, validated server-side, and the pure mapping to CSS is
unit-tested.

### 3. Browse pages reuse existing filters

Browse pages are thin server components over new aggregate queries
(`listTagsWithCounts`, `listCategoriesWithCounts`, `listSourcesWithCounts`).
Each entry links to `/?tag=…`, `/?category=…`, or `/?q=…` so the existing
`queryArticlesPage` does the work — no new filtering engine.

## Non-goals

- Free-form pixel typography or saved named themes
- Per-article reading preferences
- New library filtering semantics (browse pages only link into existing ones)

# Reader Settings

## Status

Completed

## Goal

Let each user tune the reading experience — text size, line spacing, and column
width — and have those choices persist across sessions and devices.

## Scope

### Included

- Per-user preferences: font size, line height, column width
- Enumerated values with sensible defaults that match the previous fixed look
- Persistence in a `user_preferences` table (one row per user)
- Applied server-side in the reader (no flash) via CSS variables + max-width
- A "Reading" settings card on `/settings`

### Excluded

- Free-form pixel values or saved named themes
- Per-article overrides
- Font-family selection

## Design

### Preference model

`lib/reader/preferences.ts` defines the enumerated types, defaults, a
`normalizeReaderPreferences` validator (tolerant of unknown/missing values), and
`readerStyleVars` which maps preferences to CSS custom properties
(`--reader-font-size`, `--reader-line-height`) plus a `maxWidth` value for the
reader column. This pure mapping is unit-tested.

### Storage

`user_preferences` keys on `user_id` (primary key, cascade). `lib/reader/store.ts`
reads (`getReaderPreferences`) and upserts (`saveReaderPreferences`). The Server
Action `saveReaderPreferencesAction` re-checks auth, normalizes input, upserts,
and revalidates.

### Application

The reader `<main>` receives an inline `style` carrying the CSS variables and a
`maxWidth`. `globals.css` `.article-content` consumes the variables with the
historical values as fallbacks, so unset/default preferences render exactly as
before.

## Verification

- Unit tests for `normalizeReaderPreferences` and `readerStyleVars`
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

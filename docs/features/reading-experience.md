# Reading Experience

## Status

Completed

## Goal

Make the reader comfortable and personal: listen to articles, tune typography,
own your tags/notes, and read without distraction.

## Sub-features

### Listen mode (#18)

A reader control reads the article aloud using the browser `speechSynthesis`
API (play / pause / stop, rate slider). `lib/reader/speech.ts` `chunkForSpeech`
(pure, tested) splits text into engine-friendly utterances. No network, no
budget.

### Reader themes & fonts (#19)

Reader preferences (Slice 15) gain `fontFamily` (sans / serif / mono) and a
reading `theme` (system / sepia), persisted in `user_preferences`. Applied
server-side: font via `--reader-font-family` on `.article-content`; sepia via a
`reader-theme-sepia` class on the reader column (a warm pane independent of the
global dark/light toggle). Edited on `/settings` with a live preview.

### Manual tags + article notes (#20)

Users add/remove their own tags (stored in `articles.tags`) and keep a freeform
note per article (`articles.note`). Both are edited inline in the reader. Note:
re-running AI analysis regenerates tags.

### Focus mode + selection tools (#21)

A distraction-free toggle (`f`, exit with `Esc`) hides the app chrome and side
panels to show just the article. Selecting text offers **Define** and
**Translate** (external dictionary / Google Translate) alongside the highlight
colors. `lib/reader/lookup.ts` builds those URLs (pure, tested).

## Design

See ADR-0041 and the Slice 20 design spec. Typography/theme reuse the
server-applied reader-preferences mechanism (ADR-0036); selection tools reuse
the highlighter's selection capture.

## Verification

- Unit tests: `chunkForSpeech`, `defineUrl`/`translateUrl`, extended
  reader-preference normalization
- `scripts/verify-slice20.ts` (reader prefs incl. font/theme, manual tags, notes)
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

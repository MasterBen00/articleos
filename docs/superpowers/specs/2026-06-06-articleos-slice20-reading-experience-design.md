# Slice 20 Design - Reading Experience

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #18-21. The reader is functional but flat: no audio, fixed
typography palette, no user-owned metadata, and no distraction-free mode. This
slice makes reading comfortable and personal.

## Scope & decisions

### #18 Listen mode (text-to-speech)

Use the browser `speechSynthesis` API — zero infra, zero budget. A client
control in the reader plays/pauses/stops the article and adjusts rate. Text is
chunked into utterances by a pure `chunkForSpeech` helper (synthesis engines cap
utterance length and stall on very long strings). See ADR-0041.

### #19 Reader themes & fonts

Extend the Slice 15 reader preferences with `fontFamily` (sans / serif / mono)
and a reading `theme` (system / sepia). Both are enumerated, validated, and
applied server-side: `fontFamily` via a `--reader-font-family` CSS variable on
`.article-content`; `sepia` via a `reader-theme-sepia` class on the reader
column (a warm reading pane that's independent of the global light/dark toggle).
Reuses the existing `user_preferences` plumbing; two new columns.

### #20 Manual tags + article notes

Tags are AI-only today. Add Server Actions to add/remove tags on
`articles.tags`, edited inline in the reader. Add a freeform per-article note
(`articles.note`, new column) — a "Your notes" box in the reader. Re-running AI
analysis still regenerates tags (documented).

### #21 Focus mode + selection define/translate

A distraction-free toggle hides the app chrome and side panels, leaving the
article; `f` toggles it, `Esc` exits. It sets `documentElement.dataset.readerFocus`
so the existing reader shortcuts yield `Esc` to it. Selection tools extend the
existing highlight popup with **Define** and **Translate**, opening external
services (dictionary / Google Translate) in a new tab — zero infra, reusing the
selection the highlighter already captures. Pure `defineUrl`/`translateUrl`
helpers are unit-tested.

## Non-goals

- Server/AI translation or definitions (external links are enough)
- Cloud TTS voices (browser voices only)
- Rich-text article notes (plain text)

# ArticleOS - Overview

## What this project is

ArticleOS is an **AI Information Operating System**: a platform that collects
information from public sources, organizes it intelligently, remembers user
reading behavior, and creates personalized reading experiences.

## Core idea

`collect -> organize -> read -> remember -> personalize`

Users save sources, the system extracts readable content, tracks engagement, and
uses that memory plus local/remote AI to improve what they read next.

## Constraints

- Build from scratch, deploy on Vercel, zero budget initially.
- Local AI models first (Ollama / LM Studio) behind a provider abstraction layer.
- MVP first; avoid overengineering and premature optimization.
- Prioritize maintainability and documentation.

## Current status

**Slices 1-23 are complete and verified.**

- **Slices 1-7** deliver the core loop: article ingestion, authentication,
  reading memory, recommendations, RSS, and LangGraph enrichment.
- **Slice 8** adds library power tools.
- **Slice 9** adds ambient AI and digest generation.
- **Slice 10** adds reading studio features such as highlights and shortcuts.
- **Slice 11** adds account/settings polish and discovery flows. OAuth is deferred.
- **Slice 12** adds RAG Q&A and the dashboard.
- **Slice 13** hardens the app with library pagination, rate limiting,
  route-level loading/error/not-found UI, component tests, and a durable
  enrichment jobs table.
- **Slice 14** adds streaming AI responses, multi-turn ask flows, inline
  highlight rendering, and library keyboard navigation.
- **Slice 15** adds per-user reader settings and tag/category/source browse pages.
- **Slice 16** adds persistent Ask history and a highlight workspace (colors,
  library-wide view, Markdown/CSV export).
- **Slice 17** adds digest filters, recommendation feedback, and feed
  quality-of-life (mute + keyword save rules + feed-centric view).
- **Slice 18** adds search relevance ranking + snippets + saved searches, a
  `/compose` writing workspace, and library export.
- **Slice 19** widens capture: imports (Pocket/Instapaper/Readwise), PDF/EPUB
  upload, a browser extension, a save-by-email webhook, and YouTube transcripts.
- **Slice 20** enriches reading: listen mode (TTS), reader fonts + sepia theme,
  manual tags + per-article notes, and a focus mode with selection Define/Translate.
- **Slice 21** adds organization: collections, bulk library actions, and trash.
- **Slice 22** completes the open-work batch: highlight flashcards, adjustable
  summaries, saved briefings, knowledge connections, public share links, and
  Obsidian/Notion/Readwise-oriented exports.
- **Slice 23** adds research operations and durable knowledge work: a jobs
  dashboard, saved/versioned Compose documents, scoped Ask over highlights/notes,
  and an upgraded connections graph.

Backlog items 1-10, Capture (13-17), Reading experience (18-21),
Organization (22-24), Intelligence (25-28), and Sharing/output (29-30) have
shipped, along with Slice 23 research operations (31-34). What remains is
deferred credential-dependent work (OAuth, email login) and deployment, in
`docs/backlog.md`.

## How the product is built

The platform is decomposed into slices. Each slice gets its own design spec in
`docs/superpowers/specs/`, implementation, and feature docs.

## Key entry points

- `docs/architecture.md` - how the system is structured
- `docs/setup.md` - how to run it locally
- `docs/decisions.md` - why important choices were made
- `docs/roadmap.md` - what is done and what comes next
- `docs/features/_index.md` - index of feature docs and status

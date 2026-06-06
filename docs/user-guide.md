# ArticleOS - User Guide

ArticleOS is a private AI-assisted reading workspace. You save articles and
other reading material, read them in a clean reader, organize them into a useful
library, remember highlights and notes, ask questions over your saved knowledge,
compose new writing from sources, and export or share selected outputs.

Everything is scoped to your account unless you explicitly create a public share
link.

## Core Workflow

The app is built around this loop:

```text
collect -> organize -> read -> remember -> synthesize -> share/export
```

- **Collect:** save URLs, RSS items, imports, documents, YouTube transcripts,
  browser-extension saves, and email-ingested links.
- **Organize:** use search, filters, saved searches, browse pages, collections,
  archive, favorites, trash, manual tags, and notes.
- **Read:** open clean article pages with reader settings, focus mode, TTS, and
  reading progress memory.
- **Remember:** highlight passages, add highlight notes, generate flashcards,
  and review spaced-repetition cards.
- **Synthesize:** ask questions, generate summaries, digest briefings, compose
  outlines/syntheses/comparisons, and inspect knowledge connections.
- **Share/export:** create read-only public article/composition links and export
  library or highlights as portable files.

## Accounts, Profile, And Admins

### Sign Up And Sign In

Create an account with email and password. Sign in later with the same
credentials. Credentials auth is currently the only login method; OAuth and
email recovery flows are deferred.

### Profile

Open `Profile` from the top navigation to manage your identity and account
basics.

Profile shows:

- display name and email
- saved/read/collection/review metrics
- shortcuts to collections, compositions, review, and jobs
- display-name form
- password-change form
- reading-memory summary

If you set a display name, the top navigation shows your name instead of your
email.

### Settings

Open `Settings` for preferences and data management:

- reader font size, line height, width, font family, and theme
- quick-save bookmarklet
- library exports
- highlights exports
- account deletion

### Admin Panel

Admins see `Admin` in the navigation. Admin access comes from either:

- `users.role = "admin"` in the database
- an email listed in the `ADMIN_EMAILS` environment variable

The Admin page can:

- list users and their account/data counts
- promote or demote users
- disable or enable user sign-in
- delete users

Admin actions include guardrails so you cannot disable, demote, or delete your
own active admin account from the panel.

## Saving Content

### Save A URL

Paste a URL into the Library page and submit it. ArticleOS fetches the page,
extracts readable content, sanitizes HTML, stores article text, and queues AI
enrichment when AI is configured.

### Save Page

Open `Save` for broader capture options:

- paste multiple URLs, one per line
- import Pocket HTML exports
- import Instapaper, Readwise, or generic CSV exports
- upload PDF files
- upload EPUB files
- paste YouTube links and transcripts

### Browser Extension

The MV3 extension lives under `extension/`. It reuses the app save flow so you
can save the current browser page with one action.

### Bookmarklet

Settings includes a quick-save bookmarklet. Drag it to your bookmarks bar and
click it on any article page to open ArticleOS with the current URL prefilled.

### RSS And Feeds

Open `Feeds` to subscribe to RSS or Atom sources.

You can:

- add feed URLs
- refresh one feed or all feeds
- import OPML
- export OPML
- mute noisy feeds
- configure include/exclude keyword save rules
- open a feed-specific library view

If a feed refresh fails, ArticleOS stores and displays the latest feed error.

### Save By Email

If configured by the operator, the email ingestion webhook can receive parsed
email payloads from a provider. The sender email must match a registered user.
Links in the email body are saved to that user library.

## Library

The Library page is the main workspace.

You can:

- save a new URL
- see reading stats
- continue reading started articles
- browse recommendations
- search the library
- filter by status, category, tag, source, feed, favorites, archive, or trash
- sort by newest, oldest, recently read, or most time read
- save reusable searches
- select multiple articles for bulk actions

### Reading Status

ArticleOS derives reading status from reading memory:

- `Unread`: not opened yet
- `Reading`: opened but not deeply read
- `Read`: reached the configured scroll-depth threshold

Manual controls can also mark articles read or unread.

### Favorites And Archive

Use favorites for important articles. Use archive to hide articles from the main
library without deleting them.

### Trash

Deleting an article moves it to Trash instead of permanently removing it.

In the Trash view, you can:

- restore articles
- delete forever

Trashed articles are hidden from normal library surfaces, reader routes, search,
recommendations, Ask, related articles, dashboard stats, digest, highlights, and
connections.

### Bulk Actions

Select articles in the Library to:

- archive
- mark read
- mark unread
- move to trash
- add to a collection

### Keyboard Shortcuts

In the Library:

- `/` focuses search
- `j` moves focus to the next article
- `k` moves focus to the previous article
- `Enter` opens the focused article

## Collections And Browse

### Collections

Open `Collections` to create manual reading lists. Examples:

- To read this week
- Project research
- Newsletter backlog
- Writing sources

You can add articles to collections from:

- the reader collection control
- the library bulk-selection toolbar
- the connections cluster action

### Browse

Open `Browse` to explore your library by:

- tags
- categories
- sources

Browse pages are useful when the library grows and you want a facet-first view
instead of a search-first view.

## Reader

Open any article to enter the reader.

The reader provides:

- clean sanitized article HTML
- source link
- reading progress tracking
- AI insights
- TTS listen mode
- focus mode
- highlights
- manual tags
- article notes
- collections
- public share link controls
- related articles

### Reader Preferences

Set reader preferences in `Settings`:

- font size
- line height
- column width
- font family
- theme, including sepia

Preferences apply server-side when the article loads.

### Listen Mode

Use `Listen` to read the article aloud with browser text-to-speech. You can
play, pause, stop, and adjust speed.

### Focus Mode

Use `Focus` or press `f` to hide app chrome and reader side controls. Press
`Esc` to leave focus mode.

### Selection Tools

Select text in the reader to:

- highlight with a color
- define the selection in a dictionary
- translate the selection

### Reader Shortcuts

In the reader:

- `u` or `Esc` goes back to the Library
- `f` toggles focus mode
- `s` toggles favorite
- `e` toggles archive

## Highlights, Notes, And Review

### Highlights

Select text and choose a color from the popup. Saved highlights appear:

- inline in the reader when they can be reapplied
- in the article highlights panel
- on the global `Highlights` page

Each highlight can have its own note.

### Highlight Workspace

Open `Highlights` to see all highlights across your library. You can export
highlights as Markdown or CSV.

### Article Tags And Notes

Below the article, you can edit:

- manual tags
- a freeform article note

AI re-analysis can replace article tags, so keep personal context in the note
field when you want it to persist independently.

### Review Flashcards

Open `Review` to turn highlights into flashcards.

Workflow:

1. Click `Build from highlights`.
2. Study due cards.
3. Reveal the answer.
4. Rate the answer as `again`, `hard`, `good`, or `easy`.

The rating updates the next due date with a simple spaced-repetition schedule.

## AI Features

AI is optional. Without AI configuration, ArticleOS still works for saving,
reading, organizing, highlighting, exports, feeds, and account flows.

When AI is configured, it powers:

- reader summaries
- article tagging and classification
- embeddings
- recommendations
- related articles
- Ask
- digest overviews
- briefings
- Compose
- knowledge connections

### Reader Insights

Reader insights can:

- stream a live summary
- generate `Brief`, `Detailed`, or `ELI5` summary styles
- run full analysis for summary, category, tags, and embeddings

Brief summaries update the canonical saved article summary. Detailed and ELI5
summaries stream as alternate reader views.

### Recommendations

The Library can show:

- continue-reading articles
- recommended articles

Feedback controls let you mark recommendations as:

- more like this
- less like this
- not interested

### Ask Your Reading

Open `Ask` to ask questions grounded in your saved reading.

Ask supports:

- streaming answers
- citations to source articles
- persisted conversations
- follow-up context
- library retrieval
- highlight retrieval
- note retrieval
- collection scope
- tag scope
- category scope
- source scope

If sources do not contain the answer, Ask should say there is not enough saved
reading.

### Digest And Briefings

Open `Digest` to build a recent reading digest. Filters include:

- time window
- all/unread/favorites scope
- category
- tag
- source

Generating an AI overview saves the result to `Briefings`, where you can revisit
past briefing snapshots.

### Compose

Open `Compose` to turn saved reading into new writing.

Supported actions:

- outline
- synthesis
- comparison

After generating output, you can:

- save it as a composition
- edit it later at `/compose/[id]`
- save new versions
- view version history
- create or revoke a public composition share link

### Connections

Open `Connections` to inspect article relationships inferred from embeddings.

The page includes:

- category, tag, and source filters
- graph visualization
- similarity scores
- explanations such as shared tags or shared category
- a save-cluster-as-collection action

## Sharing And Export

### Public Article Links

In the reader, use `Public share` to create a read-only public article link.
Revoke it from the same control when you no longer want it public.

### Public Composition Links

Saved compositions can also be shared publicly. Public composition links expose
the current saved content, not the private source library.

### Library Export

Settings offers library exports as:

- Markdown
- CSV
- Obsidian Markdown
- Notion CSV
- Readwise CSV

### Highlight Export

Highlights can be exported as:

- Markdown
- CSV

## Dashboard

Open `Dashboard` for a quick reading overview:

- total library stats
- recent activity
- top categories
- top sources
- top tags

## Jobs And Operations

Open `Jobs` to inspect background enrichment work.

The Jobs page shows:

- pending jobs
- retrying jobs
- running jobs
- failed jobs
- completed jobs
- recent job rows
- attempts and max attempts
- next run time
- latest error

Actions:

- drain due jobs
- rescue stale running jobs
- retry failed jobs

## Admin

Open `Admin` when your account has admin access.

The Admin page shows:

- users
- roles
- disabled status
- article counts
- highlight counts
- collection counts
- compose document counts
- joined date

Admin actions:

- promote user to admin
- demote admin to user
- disable sign-in
- re-enable sign-in
- delete user and their cascaded data

Admin access can be bootstrapped with `ADMIN_EMAILS` in `.env.local`.

## Quick Reference

| I want to... | Go to |
|--------------|-------|
| Save one URL | `Library` |
| Save many URLs | `Save` |
| Import Pocket/Instapaper/Readwise | `Save` |
| Upload PDF/EPUB | `Save` |
| Save YouTube transcript | `Save` |
| Subscribe to feeds | `Feeds` |
| Read cleanly | open an article |
| Listen to an article | reader `Listen` |
| Change reader appearance | `Settings` |
| Highlight text | select text in reader |
| See all highlights | `Highlights` |
| Review highlights | `Review` |
| Add article notes | reader note editor |
| Organize manually | `Collections` |
| Search and filter | `Library` |
| Browse facets | `Browse` |
| Ask questions | `Ask` |
| Generate digest | `Digest` |
| Revisit briefings | `Briefings` |
| Compose writing | `Compose` |
| Edit saved composition | `Compose` -> saved item |
| Explore connections | `Connections` |
| Share an article | reader `Public share` |
| Share a composition | composition editor |
| Export library | `Settings` |
| Export highlights | `Highlights` or `Settings` |
| View stats | `Dashboard` |
| Change profile/password | `Profile` |
| Inspect jobs | `Jobs` |
| Manage users | `Admin` |

## Tips

- Save first, organize later. Search, filters, archive, collections, and trash
  make cleanup safe.
- Use notes for personal interpretation and highlights for exact source quotes.
- Use collections to scope Ask and Compose to a project.
- Build flashcards from highlights after a reading session.
- Use Connections to discover clusters worth turning into collections.
- Use Briefings for weekly or project-level summaries.
- Use exports regularly if you want a portable backup.

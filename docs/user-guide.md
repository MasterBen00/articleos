# ArticleOS - User Guide

A plain-language guide to what ArticleOS does and how to use it.

## What is ArticleOS?

ArticleOS is your personal read-it-later library with a smart assistant. You
save articles from the web, read them in a clean clutter-free view, and the app
uses your reading history to help you organize, recall, and explore what you
saved.

It can help you:

- save from many sources (links, RSS, imports, PDFs/EPUBs, YouTube, email)
- keep a tidy private library with ranked search, filters, favorites, and archive
- read comfortably — your own fonts, spacing, themes, and a listen-aloud mode
- remember where you left off
- highlight important passages (in color), tag, and take notes
- summarize and tag articles, and turn reading into outlines or comparisons
- recommend what to read next (and learn from your feedback)
- answer questions using your own saved reading
- export everything back out as Markdown or CSV

Everything is private to your account.

## 1. Getting started

1. Open the app in your browser.
2. Create an account with your email and password.
3. You will land in your Library.
4. Sign in later with the same account whenever you return.

## 2. Saving articles

You can add reading in many ways:

- Paste a link into the Library page and click `Save`.
- Use the quick-save bookmarklet, or the **browser extension** (see the
  `extension/` folder), to save the page you're on.
- Open the `Save` page to:
  - paste multiple URLs, one per line
  - **import** your existing library from Pocket, Instapaper, or Readwise
    (upload or paste the export file)
  - **upload a PDF or EPUB** and read it like an article
  - paste a **YouTube** link to save its transcript
- Subscribe to RSS/Atom feeds so new items arrive automatically.
- Turn on **save-by-email** (optional setup) and forward newsletters in.

ArticleOS fetches the page and stores a clean readable copy.

## 3. Reading

Open any article from your library to use the reader.

- The article opens in a clean view without page clutter.
- ArticleOS remembers where you left off and resumes near that spot.
- Your reading time and scroll depth are tracked so articles can show as
  `Unread`, `Reading`, or `Read`.
- There is always a link back to the original source page.

### Listen mode

Click `▶ Listen` at the top of an article to have it read aloud. You can pause,
resume, stop, and change the speed. (This uses your browser's built-in voices,
so no setup is needed.)

### Make it comfortable

- **Fonts, size, spacing, width, and theme** are set once in `Settings →
  Reading` and apply to every article — including a warm **Sepia** reading theme.
- **Focus mode**: click `Focus` (or press `f`) to hide everything except the
  article. Press `Esc` to leave.

### Look things up

Select a word or phrase in the article and, alongside the highlight colors, you
can **Define** it (dictionary) or **Translate** it — each opens in a new tab.

### Your own tags and notes

Below the article you can add your **own tags** and keep a freeform **note** for
that article. (Re-running AI analysis will replace the tags.)

Reader shortcuts:

- `u` or `Esc` goes back to the library
- `f` toggles focus mode
- `s` stars the article
- `e` archives the article

## 4. Highlights and notes

To highlight something:

1. Select text in the article.
2. Pick a **color** from the floating popup.

Saved highlights work in two places:

- they appear inline inside the article (in your chosen color) when possible
- they also appear in the Highlights panel below the article

From the panel, you can add or edit a note, or delete a highlight.

The **Highlights** page (in the top nav) shows all your highlights across every
article in one place, and lets you **export** them as Markdown or CSV.

## 5. Organizing your library

On the Library page you can:

- switch between `All`, `Favorites`, and `Archive`
- search your library (results are ranked, with matching snippets)
- press `/` to jump to search
- filter by reading status, category, tag, or source
- sort by newest, oldest, recently read, or most time read
- **save a search** you use often and re-run it with one click
- use per-article actions to star, archive, delete, or mark read/unread

Use the **Browse** page to explore your library by tag, category, or source.

The library is paginated, so larger collections stay fast and easy to browse.

Library shortcuts:

- `j` moves focus to the next article
- `k` moves focus to the previous article
- `Enter` opens the focused article

## 6. AI features

If AI is configured, ArticleOS adds richer help to your reading.

### Reader insights

Inside the reader you can:

- stream a live summary
- re-summarize an article
- run full AI analysis for summary, tags, category, and embedding data

### Recommendations

The library shows:

- `Continue reading` for things you already started
- `Recommended` for articles that fit your reading patterns

On each recommendation you can tap **More**, **Less**, or **Hide** to steer what
you get suggested next.

### Compose

The `Compose` page turns saved reading into new output: pick a few articles and
generate an **outline**, a **synthesis** across them, or a **comparison**.

### Related articles

At the bottom of the reader, ArticleOS can show saved articles on similar topics.

### Ask your reading

Open the `Ask` page and type a question in plain English.

ArticleOS will:

- search your own saved reading
- answer using those saved articles
- cite the articles it used
- stream the answer live as it is generated
- keep the current conversation going so follow-up questions work naturally

### Digest

The `Digest` page shows recent articles and can generate an overview of their
main themes. You can shape it by time window, scope (unread / favorites / all),
and by category, tag, or source.

## 7. Following sources with feeds

Use the `Feeds` page to subscribe to RSS or Atom feeds.

You can:

- subscribe to a feed URL
- refresh feeds manually
- import subscriptions from OPML
- export your current subscriptions to OPML
- **mute** a noisy feed (keep the subscription but stop importing)
- set **keyword rules** so only matching items are saved (or skip unwanted ones)
- jump to a feed's saved articles

If a feed has a problem, ArticleOS will show an error on that feed entry.

## 8. Dashboard

The `Dashboard` page gives you a quick picture of your reading:

- totals
- recent activity
- top categories
- top sources
- top tags

## 9. Settings

On the `Settings` page you can:

- change your display name
- change your password
- set your **reading preferences** — text size, line spacing, column width,
  font, and reading theme (with a live preview)
- get the quick-save bookmarklet
- **export your data** — your library and your highlights, as Markdown or CSV
- delete your account

## Quick reference

| I want to... | Where |
|--------------|-------|
| Save a link | Library, `Save`, bookmarklet, or browser extension |
| Import from Pocket/Instapaper/Readwise | `Save` page |
| Read a PDF/EPUB or a YouTube transcript | `Save` page |
| Read cleanly | open any article |
| Listen to an article | `▶ Listen` in the reader |
| Read without distractions | `Focus` in the reader (or press `f`) |
| Change text size / font / theme | `Settings → Reading` |
| Highlight text (with colors) | reader selection -> pick a color |
| Define or translate a selection | reader selection -> `Define` / `Translate` |
| See all my highlights / export them | `Highlights` page |
| Add my own tags or a note | below the article in the reader |
| Find something | library search, filters, or `Browse` |
| Turn reading into an outline/summary | `Compose` page |
| Star or archive | article card or reader controls |
| Get a summary | reader insights |
| Ask a question | `Ask` page |
| Follow a site | `Feeds` page |
| Export my data | `Settings` |
| See reading stats | `Dashboard` |
| Change account settings | `Settings` |

## Tips

- The more you save, the better recommendations and Ask results become.
- Highlights are useful even without notes because they reappear in the reader.
- Try Sepia + a larger serif font in `Settings → Reading` for long-form reading.
- Listen mode is great for long articles while you do something else.
- You do not need to organize everything immediately; search, filters, archive,
  and favorites make cleanup easy later.

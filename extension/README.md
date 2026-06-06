# ArticleOS browser extension

A minimal Manifest V3 extension that saves the current tab into your ArticleOS
library with one click. It opens `<your-app>/save?url=<current tab>` in a new
tab, reusing your existing browser login — so there are no API keys or tokens to
manage.

## Load it (unpacked)

1. Run ArticleOS (e.g. `pnpm dev` → http://localhost:3000) and sign in.
2. In Chrome/Edge, open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select this `extension/` folder.
5. Pin the extension, click it, set **Your ArticleOS URL** (defaults to
   `http://localhost:3000`), then **Save current tab** on any page.

## How it works

- `manifest.json` — MV3 manifest; permissions are just `tabs` (read the active
  tab URL) and `storage` (remember your app URL).
- `popup.html` / `popup.js` — the popup UI and logic.

## Notes / future work

- This is intentionally backend-free: it leans on the app's session cookie via
  the `/save` page, the same path the bookmarklet uses.
- A future version could POST directly to a token-authenticated ingest endpoint
  and capture the current text selection as a note.

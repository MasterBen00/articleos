/* ArticleOS save extension popup (MV3).
 * Opens <appUrl>/save?url=<current tab> so the app's session-authenticated
 * quick-save flow does the work — no API token needed. */

const appUrlInput = document.getElementById("appUrl");
const saveButton = document.getElementById("save");
const statusEl = document.getElementById("status");

const DEFAULT_APP_URL = "http://localhost:3000";

// Restore the saved app URL.
chrome.storage.local.get("appUrl", (data) => {
  appUrlInput.value = data.appUrl || DEFAULT_APP_URL;
});

function normalizeBase(value) {
  const v = (value || "").trim().replace(/\/+$/, "");
  return v || DEFAULT_APP_URL;
}

saveButton.addEventListener("click", async () => {
  const base = normalizeBase(appUrlInput.value);
  chrome.storage.local.set({ appUrl: base });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !/^https?:/i.test(tab.url)) {
    statusEl.style.color = "#c33";
    statusEl.textContent = "No saveable page in this tab.";
    return;
  }

  const target = `${base}/save?url=${encodeURIComponent(tab.url)}`;
  await chrome.tabs.create({ url: target });
  statusEl.style.color = "#2a7";
  statusEl.textContent = "Opening ArticleOS…";
  setTimeout(() => window.close(), 600);
});

const FETCH_TIMEOUT_MS = 15_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; ArticleOS/0.1; +https://github.com/) FeedFetcher";

/** Fetch raw feed XML with a browser-like UA and a timeout. Throws on failure. */
export async function fetchFeedXml(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Timed out fetching that feed.");
    }
    throw new Error("Could not reach that feed URL.");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    throw new Error(`The feed returned an error (HTTP ${res.status}).`);
  }
  return res.text();
}

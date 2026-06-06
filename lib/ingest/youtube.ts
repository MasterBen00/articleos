import { IngestError } from "./errors";

/** Extract the 11-char video id from common YouTube URL shapes; null if none. */
export function parseYoutubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  const id = (raw: string | null) =>
    raw && /^[\w-]{11}$/.test(raw) ? raw : null;

  if (host === "youtu.be") return id(u.pathname.slice(1).split("/")[0]);
  if (host === "youtube.com" || host === "m.youtube.com") {
    if (u.pathname === "/watch") return id(u.searchParams.get("v"));
    const m = u.pathname.match(/^\/(embed|shorts|v)\/([\w-]{11})/);
    if (m) return id(m[2]);
  }
  return null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** Convert a YouTube timedtext transcript XML into plain text. */
export function transcriptXmlToText(xml: string): string {
  const parts: string[] = [];
  const re = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const text = decodeEntities(m[1].replace(/\s+/g, " ")).trim();
    if (text) parts.push(text);
  }
  return parts.join(" ");
}

export interface YoutubeMeta {
  videoId: string;
  url: string;
  title: string;
  /** The watch-page HTML, reused to look for caption tracks. */
  html: string;
}

export interface YoutubeTranscript {
  videoId: string;
  url: string;
  title: string;
  text: string;
}

/** Special error meaning the video exists but its transcript can't be fetched
 * server-side (YouTube increasingly blocks this) — the caller can fall back to
 * a pasted transcript. */
export class TranscriptUnavailableError extends IngestError {}

/** Fetch a YouTube video's watch page + title (works even when captions are
 * blocked server-side). */
export async function fetchYoutubeMeta(rawUrl: string): Promise<YoutubeMeta> {
  const videoId = parseYoutubeId(rawUrl);
  if (!videoId) throw new IngestError("That doesn't look like a YouTube URL.");

  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });
  if (!res.ok) throw new IngestError("Couldn't reach that YouTube video.");
  const html = await res.text();
  const title = decodeEntities(
    html.match(/<meta\s+name="title"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/ - YouTube$/, "") ||
      "YouTube video",
  ).trim();
  return { videoId, url, title, html };
}

/**
 * Fetch a YouTube video's title and caption transcript (Slice 19). Best-effort:
 * scrapes the watch page for the caption track, then fetches the timed text.
 * Throws `TranscriptUnavailableError` when the transcript can't be fetched
 * server-side so the caller can prompt for a pasted transcript instead.
 */
export async function fetchYoutubeTranscript(
  rawUrl: string,
): Promise<YoutubeTranscript> {
  const { videoId, url, title, html } = await fetchYoutubeMeta(rawUrl);

  const tracksJson = html.match(/"captionTracks":(\[[\s\S]*?\])/)?.[1];
  let baseUrl: string | undefined;
  if (tracksJson) {
    try {
      const tracks = JSON.parse(tracksJson) as {
        baseUrl?: string;
        languageCode?: string;
      }[];
      baseUrl =
        tracks.find((t) => t.languageCode?.startsWith("en"))?.baseUrl ??
        tracks[0]?.baseUrl;
    } catch {
      /* fall through */
    }
  }

  if (baseUrl) {
    const xmlRes = await fetch(baseUrl.replace(/\\u0026/g, "&"));
    if (xmlRes.ok) {
      const text = transcriptXmlToText(await xmlRes.text());
      if (text) return { videoId, url, title, text };
    }
  }

  throw new TranscriptUnavailableError(
    "YouTube didn't return a transcript for this video. Open the video, click " +
      "“…more → Show transcript”, copy it, and paste it below.",
  );
}

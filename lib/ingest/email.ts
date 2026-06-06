/** Pure parsing for inbound save-by-email (Slice 19). No I/O. */

/** Extract distinct http(s) URLs from text, trimming trailing punctuation. */
export function extractUrls(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /https?:\/\/[^\s"'<>)]+/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text ?? "")) !== null) {
    const url = m[0].replace(/[.,;:!?)\]]+$/, "");
    if (!seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

function emailFrom(raw: unknown): string {
  const s = String(raw ?? "");
  const angle = s.match(/<([^>]+)>/)?.[1] ?? s;
  return angle.trim().toLowerCase();
}

function field(payload: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = payload[k];
    if (typeof v === "string" && v) return v;
  }
  return "";
}

export interface ParsedInboundEmail {
  fromEmail: string;
  subject: string;
  urls: string[];
}

/** Normalize a provider's inbound-email payload (SendGrid / Postmark / custom)
 * into a sender + the URLs found in the body. */
export function parseInboundEmail(
  payload: Record<string, unknown>,
): ParsedInboundEmail {
  const fromEmail = emailFrom(field(payload, "from", "From", "sender", "Sender"));
  const subject = field(payload, "subject", "Subject");
  const text = field(payload, "text", "Text", "TextBody", "plain");
  const html = field(payload, "html", "Html", "HtmlBody");
  const urls = extractUrls(`${text}\n${html}`);
  return { fromEmail, subject, urls };
}

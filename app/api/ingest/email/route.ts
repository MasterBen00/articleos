import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { saveArticleForUser } from "@/lib/ingest/save";
import { parseInboundEmail } from "@/lib/ingest/email";

export const dynamic = "force-dynamic";

const MAX_URLS = 10;

/**
 * Inbound save-by-email webhook (Slice 19). An external inbound-email provider
 * (SendGrid Inbound Parse / Postmark / Cloudflare Email Worker) POSTs the parsed
 * message here. Guarded by INGEST_EMAIL_SECRET. The sender address must match a
 * registered user; URLs in the body are ingested into that user's library.
 */
export async function POST(request: Request) {
  const secret = process.env.INGEST_EMAIL_SECRET;
  if (!secret) {
    return new Response("Save-by-email is not configured.", { status: 503 });
  }

  const provided =
    request.headers.get("x-ingest-secret") ??
    new URL(request.url).searchParams.get("secret");
  if (provided !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Accept JSON or form-encoded payloads (providers differ).
  let payload: Record<string, unknown> = {};
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("application/json")) {
      payload = (await request.json()) as Record<string, unknown>;
    } else {
      const form = await request.formData();
      payload = Object.fromEntries(form.entries());
    }
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const { fromEmail, urls } = parseInboundEmail(payload);
  if (!fromEmail || urls.length === 0) {
    return Response.json({ ok: true, saved: 0, reason: "nothing to ingest" });
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, fromEmail))
    .limit(1);
  if (!user) {
    // Don't reveal whether the address is registered.
    return Response.json({ ok: true, saved: 0, reason: "no matching user" });
  }

  let saved = 0;
  for (const url of urls.slice(0, MAX_URLS)) {
    const r = await saveArticleForUser(user.id, url);
    if (r.ok) saved += 1;
  }
  return Response.json({ ok: true, saved });
}

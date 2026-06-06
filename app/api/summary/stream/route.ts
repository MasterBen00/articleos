import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { buildSummaryMessages, type SummaryStyle } from "@/lib/ai/summarize";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { sseEvent, sseHeaders } from "@/lib/streaming/sse";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.summary);
  } catch (error) {
    return new Response((error as Error).message, { status: 429 });
  }

  const payload = (await request.json().catch(() => null)) as
    | { articleId?: string; style?: string }
    | null;
  const articleId = payload?.articleId?.trim() ?? "";
  const style: SummaryStyle =
    payload?.style === "detailed" || payload?.style === "eli5"
      ? payload.style
      : "brief";

  if (!articleId) {
    return new Response("Missing articleId.", { status: 400 });
  }

  const [article] = await db
    .select({
      id: articles.id,
      userId: articles.userId,
      title: articles.title,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)))
    .limit(1);

  if (!article) {
    return new Response("Article not found.", { status: 404 });
  }

  if (!article.textContent?.trim()) {
    return new Response("This article does not have readable text yet.", {
      status: 400,
    });
  }

  const provider = getAIProvider();
  if (!provider) {
    return new Response("AI is not configured. Set AI_MODEL to enable summaries.", {
      status: 503,
    });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let summary = "";

      try {
        for await (const token of provider.completeStream(
          buildSummaryMessages({
            title: article.title,
            text: article.textContent ?? "",
            style,
          }),
          {
            temperature: style === "eli5" ? 0.35 : 0.2,
            maxTokens: style === "detailed" ? 500 : 300,
          },
        )) {
          summary += token;
          controller.enqueue(sseEvent("token", { token }));
        }

        if (style === "brief") {
          await db
            .update(articles)
            .set({
              summary: summary.trim(),
              summaryModel: provider.model,
              summarizedAt: new Date(),
            })
            .where(eq(articles.id, article.id));
        }

        controller.enqueue(sseEvent("done", {}));
        controller.close();
      } catch (error) {
        const message =
          error instanceof AIError
            ? error.message
            : "Couldn't summarize this article right now.";
        controller.enqueue(sseEvent("error", { message }));
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: sseHeaders() });
}

import { auth } from "@/auth";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { buildChatPrompt } from "@/lib/chat/prompt";
import { retrieveContext } from "@/lib/chat/retrieve";
import {
  appendMessage,
  createConversation,
  getConversationHistory,
  getConversationWithMessages,
} from "@/lib/chat/conversations";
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
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.ask);
  } catch (error) {
    return new Response((error as Error).message, { status: 429 });
  }

  const payload = (await request.json().catch(() => null)) as
    | {
        question?: string;
        conversationId?: string;
        scope?: {
          mode?: "library" | "highlights" | "notes";
          collectionId?: string | null;
          tag?: string | null;
          category?: string | null;
          source?: string | null;
        };
      }
    | null;
  const question = payload?.question?.trim() ?? "";
  const requestedConversationId = payload?.conversationId?.trim() || null;

  if (!question) {
    return new Response("Ask a question first.", { status: 400 });
  }

  const provider = getAIProvider();
  if (!provider) {
    return new Response("AI is not configured. Set AI_MODEL to enable Ask.", {
      status: 503,
    });
  }

  const userId = session.user.id;

  // Resolve (and validate ownership of) the conversation, creating one when the
  // client did not supply a valid id. History is reconstructed from storage so
  // reopened conversations continue correctly and we never trust the client.
  let conversationId = requestedConversationId;
  let title: string;
  if (conversationId) {
    const existing = await getConversationWithMessages(conversationId, userId);
    if (!existing) {
      const created = await createConversation(userId, question);
      conversationId = created.id;
      title = created.title;
    } else {
      title = existing.conversation.title;
    }
  } else {
    const created = await createConversation(userId, question);
    conversationId = created.id;
    title = created.title;
  }

  const history = await getConversationHistory(conversationId, userId);
  await appendMessage(conversationId, userId, "user", question);

  const contexts = await retrieveContext(userId, question, 5, history, payload?.scope);
  const sources = contexts.map((context) => ({
    id: context.id,
    title: context.title,
    source: context.source,
  }));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(sseEvent("meta", { conversationId, title }));
        controller.enqueue(sseEvent("sources", { sources }));

        if (contexts.length === 0) {
          const answer =
            "I couldn't find anything in your library about that yet.";
          controller.enqueue(sseEvent("token", { token: answer }));
          await appendMessage(conversationId, userId, "assistant", answer, []);
          controller.enqueue(sseEvent("done", {}));
          controller.close();
          return;
        }

        let answer = "";
        for await (const token of provider.completeStream(
          buildChatPrompt(question, contexts, history),
          {
            temperature: 0.2,
            maxTokens: 400,
          },
        )) {
          answer += token;
          controller.enqueue(sseEvent("token", { token }));
        }

        await appendMessage(conversationId, userId, "assistant", answer, sources);
        controller.enqueue(sseEvent("done", {}));
        controller.close();
      } catch (error) {
        const message =
          error instanceof AIError
            ? error.message
            : "Couldn't answer that. Try again.";
        controller.enqueue(sseEvent("error", { message }));
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: sseHeaders() });
}

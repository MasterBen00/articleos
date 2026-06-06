import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  getConversationWithMessages,
  listConversations,
} from "@/lib/chat/conversations";
import {
  listCategories,
  listSourcesWithCounts,
  listTagsWithCounts,
} from "@/lib/articles/queries";
import { listCollectionsWithCounts } from "@/lib/articles/collections";
import { AskChat, type Turn } from "./ask-chat";
import { ConversationList } from "./conversation-list";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s?.trim() ? s.trim() : null;
}

export default async function AskPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const userId = session.user.id;

  const activeId = one((await searchParams).c);

  const [conversations, active, collections, categories, tags, sources] =
    await Promise.all([
    listConversations(userId),
    activeId ? getConversationWithMessages(activeId, userId) : Promise.resolve(null),
    listCollectionsWithCounts(userId),
    listCategories(userId),
    listTagsWithCounts(userId),
    listSourcesWithCounts(userId),
  ]);

  // Pair stored messages (user → assistant) into chat turns for initial state.
  const initialTurns: Turn[] = [];
  if (active) {
    let question: string | null = null;
    for (const message of active.messages) {
      if (message.role === "user") {
        question = message.content;
      } else if (message.role === "assistant") {
        initialTurns.push({
          id: message.id,
          question: question ?? "",
          answer: message.content,
          sources: message.sources ?? [],
          status: "done",
        });
        question = null;
      }
    }
  }

  const resolvedActiveId = active ? active.conversation.id : null;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Ask your reading</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask questions answered from the articles you&apos;ve saved. Chats are
          saved so you can pick up where you left off.
        </p>
      </header>

      <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
        <aside className="md:border-r md:pr-4">
          <ConversationList
            conversations={conversations}
            activeId={resolvedActiveId}
          />
        </aside>

        <div>
          <AskChat
            key={resolvedActiveId ?? "new"}
            initialTurns={initialTurns}
            conversationId={resolvedActiveId}
            collections={collections.map((collection) => ({
              id: collection.id,
              name: collection.name,
            }))}
            categories={categories}
            tags={tags.map((tag) => tag.name)}
            sources={sources.map((source) => source.name)}
          />
        </div>
      </div>

      <p className="mt-10 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

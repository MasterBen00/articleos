"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { readSSE } from "@/lib/streaming/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatSource {
  id: string;
  title: string;
  source: string;
}

export interface Turn {
  id: string;
  question: string;
  answer: string;
  sources: ChatSource[];
  status: "streaming" | "done" | "error";
}

function getObject(value: unknown) {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function nextTurnId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export function AskChat({
  initialTurns = [],
  conversationId: initialConversationId = null,
  collections = [],
  categories = [],
  tags = [],
  sources = [],
}: {
  initialTurns?: Turn[];
  conversationId?: string | null;
  collections?: { id: string; name: string }[];
  categories?: string[];
  tags?: string[];
  sources?: string[];
}) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>(initialTurns);
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversationId,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"library" | "highlights" | "notes">("library");
  const [collectionId, setCollectionId] = useState("");
  const [tag, setTag] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;

    const form = e.currentTarget;
    const question = String(new FormData(form).get("question") ?? "").trim();
    if (!question) return;

    const turnId = nextTurnId();

    setPending(true);
    setError(null);
    setTurns((current) => [
      ...current,
      { id: turnId, question, answer: "", sources: [], status: "streaming" },
    ]);
    form.reset();

    try {
      const response = await fetch("/api/ask/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          conversationId,
          scope: {
            mode,
            collectionId: collectionId || null,
            tag: tag || null,
            category: category || null,
            source: source || null,
          },
        }),
      });

      await readSSE(response, ({ event, data }) => {
        const payload = getObject(data);

        if (event === "meta") {
          const id =
            typeof payload?.conversationId === "string"
              ? payload.conversationId
              : null;
          if (id && id !== conversationId) {
            setConversationId(id);
            // Adopt the new conversation id in the URL without a reload, and
            // refresh the server component so the sidebar shows it.
            window.history.replaceState(null, "", `/ask?c=${id}`);
            router.refresh();
          }
          return;
        }

        if (event === "sources") {
          const sources = Array.isArray(payload?.sources) ? payload.sources : [];
          setTurns((current) =>
            current.map((turn) =>
              turn.id === turnId ? { ...turn, sources } : turn,
            ),
          );
          return;
        }

        if (event === "token") {
          const token = typeof payload?.token === "string" ? payload.token : "";
          if (!token) return;
          setTurns((current) =>
            current.map((turn) =>
              turn.id === turnId
                ? { ...turn, answer: `${turn.answer}${token}` }
                : turn,
            ),
          );
          return;
        }

        if (event === "done") {
          setTurns((current) =>
            current.map((turn) =>
              turn.id === turnId ? { ...turn, status: "done" } : turn,
            ),
          );
          return;
        }

        if (event === "error") {
          const message =
            typeof payload?.message === "string"
              ? payload.message
              : "Couldn't answer that. Try again.";
          setError(message);
          setTurns((current) =>
            current.map((turn) =>
              turn.id === turnId ? { ...turn, status: "error" } : turn,
            ),
          );
        }
      });
    } catch (streamError) {
      const message =
        streamError instanceof Error
          ? streamError.message
          : "Couldn't answer that. Try again.";
      setError(message);
      setTurns((current) =>
        current.map((turn) =>
          turn.id === turnId ? { ...turn, status: "error" } : turn,
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-2 rounded-md border p-3 text-xs sm:grid-cols-5">
        <select
          aria-label="Ask mode"
          value={mode}
          onChange={(event) => setMode(event.target.value as typeof mode)}
          className="rounded-md border bg-background px-2 py-1"
        >
          <option value="library">Library</option>
          <option value="highlights">Highlights</option>
          <option value="notes">Notes</option>
        </select>
        <select
          aria-label="Collection scope"
          value={collectionId}
          onChange={(event) => setCollectionId(event.target.value)}
          className="rounded-md border bg-background px-2 py-1"
        >
          <option value="">Any collection</option>
          {collections.map((collection) => (
            <option key={collection.id} value={collection.id}>
              {collection.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Tag scope"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          className="rounded-md border bg-background px-2 py-1"
        >
          <option value="">Any tag</option>
          {tags.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          aria-label="Category scope"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-md border bg-background px-2 py-1"
        >
          <option value="">Any category</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          aria-label="Source scope"
          value={source}
          onChange={(event) => setSource(event.target.value)}
          className="rounded-md border bg-background px-2 py-1"
        >
          <option value="">Any source</option>
          {sources.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          name="question"
          placeholder="Ask anything about your saved reading..."
          autoFocus
          disabled={pending}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Thinking..." : "Ask"}
        </Button>
      </form>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {turns.length === 0 && !error && (
        <p className="text-sm text-muted-foreground">
          Answers are grounded in your library, stream live, and cite the saved
          articles they came from.
        </p>
      )}

      <div className="flex flex-col gap-6">
        {turns.map((turn) => (
          <div key={turn.id} className="flex flex-col gap-2">
            <p className="font-medium">{turn.question}</p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {turn.answer || (turn.status === "streaming" ? "Thinking..." : "")}
            </p>
            {turn.sources.length > 0 && (
              <ol className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
                {turn.sources.map((source, index) => (
                  <li key={source.id}>
                    [{index + 1}]{" "}
                    <Link
                      href={`/read/${source.id}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {source.title}
                    </Link>{" "}
                    - {source.source}
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

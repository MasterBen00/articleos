"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Conversation } from "@/lib/db/schema";
import {
  deleteConversationAction,
  renameConversationAction,
} from "@/lib/chat/conversation-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ConversationList({
  conversations,
  activeId,
}: {
  conversations: Conversation[];
  activeId: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  function submitRename(id: string) {
    const title = draft.trim();
    setEditingId(null);
    if (title) start(() => renameConversationAction(id, title));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Conversations</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.push("/ask")}
        >
          + New
        </Button>
      </div>

      {conversations.length === 0 ? (
        <p className="text-xs text-muted-foreground">No saved chats yet.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {conversations.map((c) => {
            const active = c.id === activeId;
            if (editingId === c.id) {
              return (
                <li key={c.id} className="flex gap-1">
                  <Input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitRename(c.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="h-8 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => submitRename(c.id)}
                    disabled={pending}
                  >
                    Save
                  </Button>
                </li>
              );
            }
            return (
              <li
                key={c.id}
                className={`group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${
                  active ? "bg-accent" : "hover:bg-accent/50"
                }`}
              >
                <Link href={`/ask?c=${c.id}`} className="min-w-0 flex-1 truncate">
                  {c.title}
                </Link>
                <span className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    title="Rename"
                    className="text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setDraft(c.title);
                      setEditingId(c.id);
                    }}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    className="text-xs text-muted-foreground hover:text-destructive"
                    disabled={pending}
                    onClick={() => {
                      if (!confirm("Delete this conversation?")) return;
                      start(() => void deleteConversationAction(c.id));
                    }}
                  >
                    Delete
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

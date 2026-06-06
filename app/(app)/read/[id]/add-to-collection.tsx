"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addToCollection,
  removeFromCollection,
} from "@/lib/articles/collection-actions";

export function AddToCollection({
  articleId,
  collections,
  initialMembership,
}: {
  articleId: string;
  collections: { id: string; name: string }[];
  initialMembership: string[];
}) {
  const [member, setMember] = useState<Set<string>>(new Set(initialMembership));
  const [pending, start] = useTransition();
  const router = useRouter();

  if (collections.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No collections yet — create one on the Collections page.
      </p>
    );
  }

  function toggle(collectionId: string, on: boolean) {
    setMember((prev) => {
      const next = new Set(prev);
      if (on) next.add(collectionId);
      else next.delete(collectionId);
      return next;
    });
    start(async () => {
      if (on) await addToCollection(collectionId, articleId);
      else await removeFromCollection(collectionId, articleId);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {collections.map((c) => (
        <label key={c.id} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={member.has(c.id)}
            disabled={pending}
            onChange={(e) => toggle(c.id, e.target.checked)}
          />
          {c.name}
        </label>
      ))}
    </div>
  );
}

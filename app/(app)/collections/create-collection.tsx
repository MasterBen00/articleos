"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCollection } from "@/lib/articles/collection-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CreateCollection() {
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    setName("");
    start(async () => {
      const id = await createCollection(value);
      if (id) router.push(`/collections/${id}`);
      else router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New collection name…"
        className="max-w-xs"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create"}
      </Button>
    </form>
  );
}

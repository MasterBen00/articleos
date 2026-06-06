"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { ReviewCard } from "@/lib/review/cards";
import { reviewCardAction } from "@/lib/review/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ReviewDeck({ cards }: { cards: ReviewCard[] }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [pending, start] = useTransition();
  const card = cards[index];

  if (!card) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Nothing due right now.
      </p>
    );
  }

  function rate(rating: "again" | "hard" | "good" | "easy") {
    start(async () => {
      await reviewCardAction(card.id, rating);
      setShown(false);
      setIndex((current) => current + 1);
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base">{card.title}</CardTitle>
          <span className="text-xs text-muted-foreground">
            {index + 1} / {cards.length}
          </span>
        </div>
        <Link
          href={`/read/${card.articleId}`}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          {card.source}
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <p className="leading-relaxed">{card.front}</p>
        {shown && (
          <div className="whitespace-pre-wrap rounded-md bg-muted p-3 leading-relaxed">
            {card.back}
          </div>
        )}
        {shown ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["again", "hard", "good", "easy"] as const).map((rating) => (
              <Button
                key={rating}
                type="button"
                size="sm"
                variant={rating === "good" ? "secondary" : "outline"}
                disabled={pending}
                onClick={() => rate(rating)}
              >
                {rating}
              </Button>
            ))}
          </div>
        ) : (
          <Button type="button" size="sm" onClick={() => setShown(true)}>
            Show answer
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

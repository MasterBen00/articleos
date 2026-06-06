import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { generateFlashcardsAction } from "@/lib/review/actions";
import { getReviewStats, listDueCards } from "@/lib/review/cards";
import { Button } from "@/components/ui/button";
import { ReviewDeck } from "./review-deck";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const [cards, stats] = await Promise.all([
    listDueCards(session.user.id),
    getReviewStats(session.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Review</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Turn highlights into spaced-repetition cards.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {stats.due} due · {stats.total} total
          </p>
        </div>
        <form action={generateFlashcardsAction}>
          <Button type="submit" size="sm" variant="secondary">
            Build from highlights
          </Button>
        </form>
      </header>

      <ReviewDeck cards={cards} />
    </main>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listFeeds } from "@/lib/feeds/queries";
import { removeFeedAction } from "@/lib/feeds/actions";
import { AddFeedForm } from "./add-feed-form";
import { RefreshAllButton } from "./refresh-all-button";
import { OpmlImport } from "./opml-import";
import { FeedSettings } from "./feed-settings";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const dynamic = "force-dynamic";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default async function FeedsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const feeds = await listFeeds(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Feeds</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Subscribe to RSS or Atom feeds. New items are added to your library.
        </p>
      </header>

      <section className="mb-8 flex flex-col gap-3">
        <AddFeedForm />
        <div className="flex flex-wrap items-center gap-2">
          <OpmlImport />
          {feeds.length > 0 && (
            <a
              href="/api/feeds/opml"
              className="inline-flex h-7 items-center rounded-md border border-border bg-background px-2.5 text-[0.8rem] hover:bg-muted"
            >
              Export OPML
            </a>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Subscriptions ({feeds.length})
          </h2>
          {feeds.length > 0 && <RefreshAllButton />}
        </div>

        {feeds.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No feeds yet. Add one above — try a blog or news site&apos;s RSS URL.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {feeds.map((feed) => (
              <li key={feed.id}>
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {feed.title || hostOf(feed.url)}
                        </CardTitle>
                        <CardDescription className="truncate">
                          {feed.url}
                        </CardDescription>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {feed.articleCount > 0 ? (
                            <Link
                              href={`/?feed=${feed.id}`}
                              className="hover:text-foreground hover:underline"
                            >
                              {feed.articleCount} article
                              {feed.articleCount === 1 ? "" : "s"}
                            </Link>
                          ) : (
                            <>0 articles</>
                          )}
                          {feed.lastFetchedAt
                            ? ` · updated ${feed.lastFetchedAt.toLocaleDateString()}`
                            : " · not fetched yet"}
                        </p>
                        {feed.lastError && (
                          <p className="mt-1 text-xs text-destructive">
                            ⚠ {feed.lastError}
                          </p>
                        )}
                        <FeedSettings
                          feedId={feed.id}
                          isMuted={feed.isMuted}
                          include={feed.includeKeywords ?? ""}
                          exclude={feed.excludeKeywords ?? ""}
                        />
                      </div>
                      <form action={removeFeedAction}>
                        <input type="hidden" name="feedId" value={feed.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Remove
                        </Button>
                      </form>
                    </div>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-8 text-sm">
        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground"
        >
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

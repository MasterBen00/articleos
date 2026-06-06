import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getRecentForDigest } from "@/lib/digest/digest";
import { DigestOverview } from "./digest-overview";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DigestPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const items = await getRecentForDigest(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Your digest</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Recent unread articles from the last 7 days.
        </p>
      </header>

      <DigestOverview disabled={items.length === 0} />

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing new to read. Save a URL or subscribe to a feed.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((it) => (
            <li key={it.id}>
              <Link href={`/read/${it.id}`} className="block">
                <Card className="transition-colors hover:border-ring">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {it.source}
                      </span>
                      {it.category && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          {it.category}
                        </span>
                      )}
                    </div>
                    <CardTitle className="text-base leading-snug">
                      {it.title}
                    </CardTitle>
                    {it.summary && (
                      <CardDescription className="line-clamp-2">
                        {it.summary}
                      </CardDescription>
                    )}
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

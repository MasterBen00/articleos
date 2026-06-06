import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  listTagsWithCounts,
  listCategoriesWithCounts,
  listSourcesWithCounts,
} from "@/lib/articles/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const FACETS = [
  { href: "/browse/tags", title: "Tags", blurb: "Topics your AI tagged" },
  {
    href: "/browse/categories",
    title: "Categories",
    blurb: "How articles are classified",
  },
  { href: "/browse/sources", title: "Sources", blurb: "Where articles came from" },
] as const;

export default async function BrowsePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const userId = session.user.id;

  const [tags, categories, sources] = await Promise.all([
    listTagsWithCounts(userId),
    listCategoriesWithCounts(userId),
    listSourcesWithCounts(userId),
  ]);
  const counts = {
    "/browse/tags": tags.length,
    "/browse/categories": categories.length,
    "/browse/sources": sources.length,
  } as Record<string, number>;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Browse</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Explore your library by tag, category, and source.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {FACETS.map((f) => (
          <Link key={f.href} href={f.href} className="block">
            <Card className="h-full transition-colors hover:border-ring">
              <CardHeader>
                <CardTitle className="text-base">
                  {f.title}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({counts[f.href]})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {f.blurb}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

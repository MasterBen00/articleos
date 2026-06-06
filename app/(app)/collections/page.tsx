import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listCollectionsWithCounts } from "@/lib/articles/collections";
import { CreateCollection } from "./create-collection";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const collections = await listCollectionsWithCounts(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Group articles into reading lists.
        </p>
      </header>

      <section className="mb-8">
        <CreateCollection />
      </section>

      {collections.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No collections yet. Create one above, then add articles from the reader
          or by selecting them in your library.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {collections.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.id}`} className="block">
                <Card className="transition-colors hover:border-ring">
                  <CardHeader>
                    <CardTitle className="text-base">
                      {c.name}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        ({c.count})
                      </span>
                    </CardTitle>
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

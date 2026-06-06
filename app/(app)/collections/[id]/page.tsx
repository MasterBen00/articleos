import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCollectionWithArticles } from "@/lib/articles/collections";
import { ArticleCard } from "@/app/components/article-card";
import { CollectionHeader } from "./collection-header";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function CollectionPage({ params }: Params) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const { id } = await params;
  const data = await getCollectionWithArticles(id, session.user.id);
  if (!data) notFound();

  const { collection, items } = data;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <CollectionHeader id={collection.id} name={collection.name} count={items.length} />

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          This collection is empty. Add articles from the reader or by selecting
          them in your library.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((article) => (
            <li key={article.id}>
              <ArticleCard article={article} />
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-sm">
        <Link href="/collections" className="text-muted-foreground hover:text-foreground">
          ← All collections
        </Link>
      </p>
    </main>
  );
}

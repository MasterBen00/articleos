import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getKnowledgeConnections } from "@/lib/connections/graph";
import {
  listCategories,
  listSourcesWithCounts,
  listTagsWithCounts,
} from "@/lib/articles/queries";
import { Card, CardContent } from "@/components/ui/card";
import { ConnectionsGraph } from "./connections-graph";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() || null;
}

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const raw = await searchParams;
  const filters = {
    category: one(raw.category),
    source: one(raw.source),
    tag: one(raw.tag),
  };
  const [graph, categories, tags, sources] = await Promise.all([
    getKnowledgeConnections(session.user.id, filters),
    listCategories(session.user.id),
    listTagsWithCounts(session.user.id),
    listSourcesWithCounts(session.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cross-article links inferred from existing embeddings.
        </p>
      </header>

      <form className="mb-6 grid gap-2 text-xs sm:grid-cols-4">
        <select name="category" defaultValue={filters.category ?? ""} className="rounded-md border bg-background px-2 py-1">
          <option value="">Any category</option>
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <select name="tag" defaultValue={filters.tag ?? ""} className="rounded-md border bg-background px-2 py-1">
          <option value="">Any tag</option>
          {tags.map((tag) => (
            <option key={tag.name} value={tag.name}>{tag.name}</option>
          ))}
        </select>
        <select name="source" defaultValue={filters.source ?? ""} className="rounded-md border bg-background px-2 py-1">
          <option value="">Any source</option>
          {sources.map((source) => (
            <option key={source.name} value={source.name}>{source.name}</option>
          ))}
        </select>
        <button type="submit" className="rounded-md border px-3 py-1 hover:border-ring">
          Filter
        </button>
      </form>

      {graph.edges.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No strong connections yet. Analyze more articles to create embeddings.
        </p>
      ) : (
        <>
          <ConnectionsGraph graph={graph} />
          <ul className="mt-6 flex flex-col gap-3">
          {graph.edges.map((edge) => (
            <li key={`${edge.from.id}-${edge.to.id}`}>
              <Card>
                <CardContent className="grid gap-3 p-4 text-sm sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <Link
                    href={`/read/${edge.from.id}`}
                    className="font-medium hover:text-primary"
                  >
                    {edge.from.title}
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                      {edge.from.source}
                    </span>
                  </Link>
                  <span className="rounded-full bg-primary/10 px-2 py-1 text-center text-xs font-medium text-primary">
                    {Math.round(edge.score * 100)}%
                    <span className="mt-1 block font-normal text-primary/80">
                      {edge.reason}
                    </span>
                  </span>
                  <Link
                    href={`/read/${edge.to.id}`}
                    className="font-medium hover:text-primary sm:text-right"
                  >
                    {edge.to.title}
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                      {edge.to.source}
                    </span>
                  </Link>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
        </>
      )}
    </main>
  );
}

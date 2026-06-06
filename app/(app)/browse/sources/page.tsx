import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listSourcesWithCounts } from "@/lib/articles/queries";
import { FacetList } from "../facet-list";

export const dynamic = "force-dynamic";

export default async function BrowseSourcesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const sources = await listSourcesWithCounts(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Sources</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {sources.length} source{sources.length === 1 ? "" : "s"} in your
          library.
        </p>
      </header>

      <FacetList
        facets={sources}
        hrefFor={(name) => `/?source=${encodeURIComponent(name)}`}
        empty="No sources yet. Save some articles to see where they came from."
      />

      <p className="mt-8 text-sm">
        <Link href="/browse" className="text-muted-foreground hover:text-foreground">
          ← Back to browse
        </Link>
      </p>
    </main>
  );
}

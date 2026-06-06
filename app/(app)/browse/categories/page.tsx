import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listCategoriesWithCounts } from "@/lib/articles/queries";
import { FacetList } from "../facet-list";

export const dynamic = "force-dynamic";

export default async function BrowseCategoriesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const categories = await listCategoriesWithCounts(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {categories.length} categor{categories.length === 1 ? "y" : "ies"} in
          your library.
        </p>
      </header>

      <FacetList
        facets={categories}
        hrefFor={(name) => `/?category=${encodeURIComponent(name)}`}
        empty="No categories yet. Analyze articles with AI to classify them."
      />

      <p className="mt-8 text-sm">
        <Link href="/browse" className="text-muted-foreground hover:text-foreground">
          ← Back to browse
        </Link>
      </p>
    </main>
  );
}

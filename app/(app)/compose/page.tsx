import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listArticles } from "@/lib/articles/queries";
import { isAIConfigured } from "@/lib/ai/config";
import { ComposeWorkspace } from "./compose-workspace";

export const dynamic = "force-dynamic";

export default async function ComposePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const articles = await listArticles(session.user.id);
  const options = articles.map((a) => ({
    id: a.id,
    title: a.title ?? "Untitled",
    source: a.siteName ?? "",
  }));

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Compose</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Turn saved reading into an outline, a topic synthesis, or a comparison.
        </p>
      </header>

      {!isAIConfigured() && (
        <p className="mb-6 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          AI is not configured. Set <code>AI_MODEL</code> to enable Compose.
        </p>
      )}

      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Save some articles first, then come back to compose from them.
        </p>
      ) : (
        <ComposeWorkspace options={options} />
      )}

      <p className="mt-10 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAIConfigured } from "@/lib/ai/config";
import {
  listComposeArticleOptions,
  listComposeDocuments,
} from "@/lib/compose/documents";
import { ComposeWorkspace } from "./compose-workspace";

export const dynamic = "force-dynamic";

export default async function ComposePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const [options, documents] = await Promise.all([
    listComposeArticleOptions(session.user.id),
    listComposeDocuments(session.user.id),
  ]);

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

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Saved compositions
        </h2>
        {documents.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Saved outputs will appear here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {documents.map((document) => (
              <li key={document.id}>
                <Link
                  href={`/compose/${document.id}`}
                  className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm hover:border-ring"
                >
                  <span>
                    <span className="block font-medium">{document.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {document.kind} · {document.updatedAt.toLocaleDateString()}
                    </span>
                  </span>
                  {document.isShared && (
                    <span className="text-xs text-muted-foreground">shared</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-10 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

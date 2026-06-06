import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { deleteComposeDocumentAction } from "@/lib/compose/document-actions";
import { getComposeDocument } from "@/lib/compose/documents";
import { Button } from "@/components/ui/button";
import { ComposeEditor } from "./compose-editor";

export const dynamic = "force-dynamic";

export default async function ComposeDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { id } = await params;
  const record = await getComposeDocument(id, session.user.id);
  if (!record) notFound();

  const { document, versions } = record;
  const sharePath =
    document.shareToken && !document.shareRevokedAt
      ? `/share/compose/${document.shareToken}`
      : null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/compose" className="text-sm text-muted-foreground hover:text-foreground">
            Compose
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {document.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {document.kind} · {versions.length} versions
          </p>
        </div>
        <form action={deleteComposeDocumentAction}>
          <input type="hidden" name="id" value={document.id} />
          <Button type="submit" size="sm" variant="outline">
            Delete
          </Button>
        </form>
      </header>

      <ComposeEditor
        id={document.id}
        initialTitle={document.title}
        initialContent={document.currentContent}
        initialSharePath={sharePath}
      />

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Version history
        </h2>
        <ul className="flex flex-col gap-2">
          {versions.map((version) => (
            <li key={version.id} className="rounded-md border p-3 text-sm">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-medium">Version {version.version}</span>
                <span className="text-xs text-muted-foreground">
                  {version.createdAt.toLocaleString()}
                </span>
              </div>
              <p className="line-clamp-3 whitespace-pre-wrap text-muted-foreground">
                {version.content}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicComposeDocument } from "@/lib/compose/documents";

export const dynamic = "force-dynamic";

export default async function SharedComposePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const document = await getPublicComposeDocument(token);
  if (!document) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8 border-b pb-6">
        <p className="text-sm text-muted-foreground">Shared composition</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {document.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {document.kind} · updated {document.updatedAt.toLocaleDateString()}
        </p>
      </header>

      <article className="whitespace-pre-wrap text-sm leading-relaxed">
        {document.currentContent}
      </article>

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ArticleOS
        </Link>
      </p>
    </main>
  );
}

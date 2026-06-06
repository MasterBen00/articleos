import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicShare } from "@/lib/sharing/links";

export const dynamic = "force-dynamic";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const share = await getPublicShare(token);
  if (!share) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8 border-b pb-6">
        <p className="text-sm text-muted-foreground">{share.source}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{share.title}</h1>
        {share.byline && <p className="mt-2 text-sm text-muted-foreground">{share.byline}</p>}
        <p className="mt-4 text-sm">
          <Link href={share.url} className="text-muted-foreground hover:text-foreground">
            Original source
          </Link>
        </p>
      </header>

      {share.summary && (
        <section className="mb-8 rounded-md bg-muted p-4 text-sm leading-relaxed">
          {share.summary}
        </section>
      )}

      {share.contentHtml ? (
        <article
          className="prose prose-neutral max-w-none dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: share.contentHtml }}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          The full cleaned article text is not available for this share.
        </p>
      )}
    </main>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { saveArticleForUser } from "@/lib/ingest/save";
import { BulkSave } from "./bulk-save";
import {
  ImportForm,
  UploadDocumentForm,
  YoutubeForm,
} from "./capture-forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ url?: string }>;

export default async function SavePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const { url } = await searchParams;
  // Quick-save: if a ?url= was passed (e.g. by the bookmarklet), save it now.
  const quick = url ? await saveArticleForUser(session.user.id, url) : null;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Save articles</h1>
      </header>

      {quick && (
        <Card className="mb-6">
          <CardContent className="text-sm">
            {quick.ok ? (
              <span>
                Saved.{" "}
                <Link
                  href={`/read/${quick.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Open it →
                </Link>
              </span>
            ) : (
              <span className="text-destructive">{quick.error}</span>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bulk add</CardTitle>
          </CardHeader>
          <CardContent>
            <BulkSave />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Import from Pocket / Instapaper / Readwise
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ImportForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload PDF / EPUB</CardTitle>
          </CardHeader>
          <CardContent>
            <UploadDocumentForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">YouTube transcript</CardTitle>
          </CardHeader>
          <CardContent>
            <YoutubeForm />
          </CardContent>
        </Card>
      </div>

      <p className="mt-8 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

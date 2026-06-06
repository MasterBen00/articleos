import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { NameForm, PasswordForm, DeleteAccount } from "./settings-forms";
import { ReaderSettings } from "./reader-settings";
import { Bookmarklet } from "./bookmarklet";
import { getReaderPreferences } from "@/lib/reader/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const readerPrefs = await getReaderPreferences(session.user.id);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">{session.user.email}</p>
      </header>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <NameForm initialName={session.user.name ?? ""} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Password</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reading</CardTitle>
          </CardHeader>
          <CardContent>
            <ReaderSettings initial={readerPrefs} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick save</CardTitle>
          </CardHeader>
          <CardContent>
            <Bookmarklet />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Data export</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-muted-foreground">
              Download your data as portable files.
            </p>
            <div className="flex flex-wrap gap-2 text-sm">
              <a
                href="/api/library/export?format=md"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Library .md
              </a>
              <a
                href="/api/library/export?format=csv"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Library .csv
              </a>
              <a
                href="/api/library/export?format=obsidian"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Obsidian .md
              </a>
              <a
                href="/api/library/export?format=notion"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Notion .csv
              </a>
              <a
                href="/api/library/export?format=readwise"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Readwise .csv
              </a>
              <a
                href="/api/highlights/export?format=md"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Highlights .md
              </a>
              <a
                href="/api/highlights/export?format=csv"
                className="rounded-md border px-3 py-1.5 hover:border-ring"
              >
                Highlights .csv
              </a>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base text-destructive">Danger zone</CardTitle>
          </CardHeader>
          <CardContent>
            <DeleteAccount />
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

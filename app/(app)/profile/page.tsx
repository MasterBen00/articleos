import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listCollectionsWithCounts } from "@/lib/articles/collections";
import { getLibraryStats } from "@/lib/articles/queries";
import { listComposeDocuments } from "@/lib/compose/documents";
import { getReviewStats } from "@/lib/review/cards";
import { NameForm, PasswordForm } from "../settings/settings-forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const [stats, collections, review, compositions] = await Promise.all([
    getLibraryStats(session.user.id),
    listCollectionsWithCounts(session.user.id),
    getReviewStats(session.user.id),
    listComposeDocuments(session.user.id),
  ]);

  const displayName = session.user.name?.trim() || session.user.email || "Reader";
  const initials = initialsOf(displayName);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <header className="mb-8 rounded-lg border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid size-14 place-items-center rounded-lg bg-primary text-lg font-semibold text-primary-foreground">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Profile</p>
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {displayName}
            </h1>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {session.user.email}
            </p>
          </div>
        </div>
      </header>

      <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Saved" value={stats.total} />
        <Metric label="Read" value={stats.read} />
        <Metric label="Collections" value={collections.length} />
        <Metric label="Review due" value={review.due} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Identity</CardTitle>
            </CardHeader>
            <CardContent>
              <NameForm initialName={session.user.name ?? ""} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
            </CardHeader>
            <CardContent>
              <PasswordForm />
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Workspace</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <ProfileLink href="/collections" label="Collections" value={collections.length} />
              <ProfileLink href="/compose" label="Saved compositions" value={compositions.length} />
              <ProfileLink href="/review" label="Flashcards due" value={review.due} />
              <ProfileLink href="/jobs" label="Background jobs" value="Open" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reading Memory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>{stats.unread} unread articles</p>
              <p>{stats.reading} in progress</p>
              <p>{Math.round(stats.totalReadSeconds / 60)} total reading minutes</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function ProfileLink({
  href,
  label,
  value,
}: {
  href: string;
  label: string;
  value: number | string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-md border px-3 py-2 hover:border-ring"
    >
      <span>{label}</span>
      <span className="text-muted-foreground">{value}</span>
    </Link>
  );
}

function initialsOf(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

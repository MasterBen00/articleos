import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listBriefings } from "@/lib/briefings/briefings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function BriefingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const briefings = await listBriefings(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Briefings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Saved AI briefings generated from your digest filters.
        </p>
      </header>

      {briefings.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No briefings yet. Generate an overview from the digest page to save one.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {briefings.map((briefing) => (
            <li key={briefing.id}>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-base">{briefing.title}</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      {briefing.createdAt.toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed">
                  {briefing.overview}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-sm">
        <Link href="/digest" className="text-muted-foreground hover:text-foreground">
          Back to digest
        </Link>
      </p>
    </main>
  );
}

import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./components/theme-toggle";

/**
 * Guard for all authenticated app routes. Redirects to /signin when there is no
 * session. Server Actions additionally re-check auth (defense in depth).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/signin");
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b" data-app-chrome>
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold tracking-tight">
              ArticleOS
            </Link>
            <nav className="flex items-center gap-3 text-sm text-muted-foreground">
              <Link href="/dashboard" className="hover:text-foreground">
                Dashboard
              </Link>
              <Link href="/browse" className="hover:text-foreground">
                Browse
              </Link>
              <Link href="/ask" className="hover:text-foreground">
                Ask
              </Link>
              <Link href="/compose" className="hover:text-foreground">
                Compose
              </Link>
              <Link href="/highlights" className="hover:text-foreground">
                Highlights
              </Link>
              <Link href="/feeds" className="hover:text-foreground">
                Feeds
              </Link>
              <Link href="/digest" className="hover:text-foreground">
                Digest
              </Link>
              <Link href="/settings" className="hover:text-foreground">
                Settings
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {session.user.email}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/signin" });
              }}
            >
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

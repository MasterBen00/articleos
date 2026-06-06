import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { Newspaper, User } from "lucide-react";
import { AppNav } from "./components/app-nav";
import { ThemeToggle } from "./components/theme-toggle";
import { isAdminIdentity } from "@/lib/admin/access";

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
  const displayName = session.user.name?.trim() || session.user.email || "Profile";
  const isAdmin = isAdminIdentity(session.user);

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_top_left,color-mix(in_oklch,var(--primary)_8%,transparent),transparent_34rem)]">
      <header className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/78" data-app-chrome>
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
          <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <Newspaper className="size-4" />
            </span>
            <span className="truncate">ArticleOS</span>
          </Link>
          <AppNav isAdmin={isAdmin} />
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/profile"
              className="hidden max-w-44 items-center gap-2 truncate rounded-md border bg-card px-2 py-1.5 text-sm hover:border-ring sm:flex"
            >
              <User className="size-3.5 text-muted-foreground" />
              <span className="truncate">{displayName}</span>
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/signin" });
              }}
            >
              <Button type="submit" variant="outline" size="sm" className="px-2 sm:px-2.5">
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

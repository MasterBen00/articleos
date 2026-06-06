import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center px-4 py-16">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The page may have moved, or the article may not belong to this account.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Back to library
        </Link>
        <Link
          href="/signin"
          className="rounded-md border px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}

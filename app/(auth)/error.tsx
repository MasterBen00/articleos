"use client";

import Link from "next/link";

export default function AuthError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <div className="rounded-xl border p-6">
        <h1 className="text-xl font-semibold tracking-tight">
          We couldn&apos;t load the auth page.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error.message || "Please try again."}
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            Retry
          </button>
          <Link
            href="/"
            className="rounded-md border px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}

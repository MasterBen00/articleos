"use client";

import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col justify-center px-4 py-16">
      <p className="text-sm font-medium text-primary">Request failed</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        We couldn&apos;t load this part of ArticleOS.
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {error.message || "Please refresh or try again."}
      </p>
      <div className="mt-6 flex gap-3">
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
          Back to library
        </Link>
      </div>
    </main>
  );
}

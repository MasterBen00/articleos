"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-16">
          <p className="text-sm font-medium text-primary">Something broke</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            The app hit an unexpected error.
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {error.message || "Please try again."}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 w-fit rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

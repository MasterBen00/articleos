import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AskChat } from "./ask-chat";

export const dynamic = "force-dynamic";

export default async function AskPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Ask your reading</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask questions answered from the articles you&apos;ve saved.
        </p>
      </header>

      <AskChat />

      <p className="mt-10 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}

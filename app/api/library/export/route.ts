import { auth } from "@/auth";
import { listArticlesForExport } from "@/lib/articles/queries";
import { articlesToCsv, articlesToMarkdown } from "@/lib/articles/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const format =
    new URL(request.url).searchParams.get("format") === "csv" ? "csv" : "md";

  const rows = await listArticlesForExport(session.user.id);
  const body = format === "csv" ? articlesToCsv(rows) : articlesToMarkdown(rows);

  const contentType =
    format === "csv" ? "text/csv; charset=utf-8" : "text/markdown; charset=utf-8";
  const filename = format === "csv" ? "library.csv" : "library.md";

  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

import { auth } from "@/auth";
import { listAllHighlights } from "@/lib/highlights/queries";
import {
  highlightsToCsv,
  highlightsToMarkdown,
  type ExportHighlight,
} from "@/lib/highlights/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const format =
    new URL(request.url).searchParams.get("format") === "csv" ? "csv" : "md";

  const rows = await listAllHighlights(session.user.id);
  const exportRows: ExportHighlight[] = rows.map((r) => ({
    articleTitle: r.articleTitle,
    articleUrl: r.articleUrl,
    quote: r.quote,
    note: r.note,
    color: r.color,
    createdAt: r.createdAt,
  }));

  const body =
    format === "csv"
      ? highlightsToCsv(exportRows)
      : highlightsToMarkdown(exportRows);

  const contentType =
    format === "csv" ? "text/csv; charset=utf-8" : "text/markdown; charset=utf-8";
  const filename = format === "csv" ? "highlights.csv" : "highlights.md";

  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

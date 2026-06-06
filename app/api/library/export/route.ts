import { auth } from "@/auth";
import { listArticlesForExport } from "@/lib/articles/queries";
import {
  articlesToCsv,
  articlesToMarkdown,
  articlesToNotionCsv,
  articlesToObsidianMarkdown,
  articlesToReadwiseCsv,
} from "@/lib/articles/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const format = new URL(request.url).searchParams.get("format") ?? "md";

  const rows = await listArticlesForExport(session.user.id);
  const body =
    format === "csv"
      ? articlesToCsv(rows)
      : format === "notion"
        ? articlesToNotionCsv(rows)
        : format === "readwise"
          ? articlesToReadwiseCsv(rows)
          : format === "obsidian"
            ? articlesToObsidianMarkdown(rows)
            : articlesToMarkdown(rows);

  const contentType =
    format === "csv" || format === "notion" || format === "readwise"
      ? "text/csv; charset=utf-8"
      : "text/markdown; charset=utf-8";
  const filename =
    format === "csv"
      ? "library.csv"
      : format === "notion"
        ? "articleos-notion.csv"
        : format === "readwise"
          ? "articleos-readwise.csv"
          : format === "obsidian"
            ? "articleos-obsidian.md"
            : "library.md";

  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

/** Pure export formatters for the library (Slice 18). */

export interface ExportArticle {
  title: string | null;
  url: string;
  source: string;
  category: string | null;
  tags: string[] | null;
  status: string;
  summary: string | null;
  createdAt: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function csvField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** Render the library to CSV (header + one row per article). */
export function articlesToCsv(rows: ExportArticle[]): string {
  const header = [
    "Title",
    "URL",
    "Source",
    "Category",
    "Tags",
    "Status",
    "Summary",
    "Saved",
  ];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.title ?? "Untitled",
        r.url,
        r.source,
        r.category ?? "",
        (r.tags ?? []).join("; "),
        r.status,
        r.summary ?? "",
        toIso(r.createdAt),
      ]
        .map((v) => csvField(String(v)))
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

/** Render the library to Markdown (one entry per article). */
export function articlesToMarkdown(rows: ExportArticle[]): string {
  const out: string[] = ["# Library", ""];
  for (const r of rows) {
    out.push(`## [${r.title ?? "Untitled"}](${r.url})`);
    const meta = [r.source, r.category, r.status]
      .filter((x): x is string => Boolean(x))
      .join(" · ");
    if (meta) out.push(`*${meta}*`);
    if (r.tags && r.tags.length > 0) out.push(`Tags: ${r.tags.join(", ")}`);
    if (r.summary) out.push("", r.summary);
    out.push("");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

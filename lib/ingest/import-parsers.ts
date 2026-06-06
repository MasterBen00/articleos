/** Pure parsers for service exports (Slice 19). No I/O. */

export interface ImportedItem {
  url: string;
  title?: string;
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/** Parse a Pocket HTML export into {url, title} items (deduped by url). */
export function parsePocketExport(html: string): ImportedItem[] {
  const items: ImportedItem[] = [];
  const seen = new Set<string>();
  const anchor = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchor.exec(html)) !== null) {
    const url = m[1].trim();
    if (!isHttpUrl(url) || seen.has(url)) continue;
    seen.add(url);
    const title = m[2].replace(/<[^>]*>/g, "").trim();
    items.push(title ? { url, title } : { url });
  }
  return items;
}

/** Split a single CSV line, honoring quoted fields and doubled quotes. */
function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields.map((f) => f.trim());
}

/** Parse a CSV export (Instapaper / Readwise / generic) into {url, title} items.
 * Detects the URL and Title columns case-insensitively. */
export function parseCsvImport(csv: string): ImportedItem[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const urlIdx = header.findIndex((h) => h === "url" || h.includes("url"));
  const titleIdx = header.findIndex((h) => h === "title" || h.includes("title"));
  if (urlIdx === -1) return [];

  const items: ImportedItem[] = [];
  const seen = new Set<string>();
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const url = (cells[urlIdx] ?? "").trim();
    if (!isHttpUrl(url) || seen.has(url)) continue;
    seen.add(url);
    const title = titleIdx >= 0 ? (cells[titleIdx] ?? "").trim() : "";
    items.push(title ? { url, title } : { url });
  }
  return items;
}

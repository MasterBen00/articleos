import { JSDOM } from "jsdom";
import { extractText, getDocumentProxy } from "unpdf";
import { unzipSync, strFromU8 } from "fflate";
import { textToParagraphHtml, cleanTitle } from "./document-format";
import { IngestError } from "./errors";

export interface ExtractedDocument {
  title: string;
  contentHtml: string;
  textContent: string;
}

/** Extract text + paragraph HTML from a PDF (via unpdf / pdf.js). */
export async function extractPdf(
  bytes: Uint8Array,
  filename: string,
): Promise<ExtractedDocument> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  const merged = Array.isArray(text) ? text.join("\n\n") : text;
  const clean = (merged ?? "").trim();
  if (!clean) throw new IngestError("Couldn't extract any text from that PDF.");
  return {
    title: cleanTitle(filename),
    textContent: clean,
    contentHtml: textToParagraphHtml(clean),
  };
}

function decode(files: Record<string, Uint8Array>, path: string): string | null {
  const entry = files[path] ?? files[path.replace(/^\//, "")];
  return entry ? strFromU8(entry) : null;
}

function resolveRelative(base: string, href: string): string {
  const baseDir = base.includes("/") ? base.replace(/\/[^/]*$/, "/") : "";
  const joined = `${baseDir}${href}`.replace(/[^/]+\/\.\.\//g, "");
  return joined.replace(/^\//, "");
}

/** Extract title + concatenated chapter HTML/text from an EPUB (zip of XHTML). */
export async function extractEpub(
  bytes: Uint8Array,
  filename: string,
): Promise<ExtractedDocument> {
  const files = unzipSync(bytes);

  // Locate the OPF package document via META-INF/container.xml.
  let opfPath: string | null = null;
  const container = decode(files, "META-INF/container.xml");
  if (container) {
    opfPath = container.match(/full-path=["']([^"']+)["']/i)?.[1] ?? null;
  }

  let title = cleanTitle(filename);
  let docPaths: string[] = [];

  const opf = opfPath ? decode(files, opfPath) : null;
  if (opf) {
    const dcTitle = opf.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i)?.[1];
    if (dcTitle?.trim()) title = dcTitle.replace(/<[^>]*>/g, "").trim();

    // manifest id -> href, then spine itemref order.
    const manifest = new Map<string, string>();
    const itemRe = /<item\b[^>]*\bid=["']([^"']+)["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi;
    let mi: RegExpExecArray | null;
    while ((mi = itemRe.exec(opf)) !== null) manifest.set(mi[1], mi[2]);

    const spine: string[] = [];
    const refRe = /<itemref\b[^>]*\bidref=["']([^"']+)["'][^>]*>/gi;
    let mr: RegExpExecArray | null;
    while ((mr = refRe.exec(opf)) !== null) {
      const href = manifest.get(mr[1]);
      if (href) spine.push(resolveRelative(opfPath!, href));
    }
    docPaths = spine;
  }

  // Fallback: every (x)html entry in name order.
  if (docPaths.length === 0) {
    docPaths = Object.keys(files)
      .filter((n) => /\.(x?html?)$/i.test(n))
      .sort();
  }

  const htmlParts: string[] = [];
  const textParts: string[] = [];
  for (const path of docPaths) {
    const raw = decode(files, path);
    if (!raw) continue;
    try {
      const body = new JSDOM(raw).window.document.body;
      if (!body) continue;
      htmlParts.push(body.innerHTML);
      const t = body.textContent?.trim();
      if (t) textParts.push(t);
    } catch {
      // skip unparseable chapter
    }
  }

  const textContent = textParts.join("\n\n").trim();
  if (!textContent) throw new IngestError("Couldn't extract any text from that EPUB.");
  return {
    title,
    textContent,
    contentHtml: htmlParts.join("\n") || textToParagraphHtml(textContent),
  };
}

/** Dispatch by filename/mime to the right extractor. */
export async function extractDocument(
  filename: string,
  mime: string,
  bytes: Uint8Array,
): Promise<ExtractedDocument> {
  const name = filename.toLowerCase();
  if (name.endsWith(".pdf") || mime === "application/pdf") {
    return extractPdf(bytes, filename);
  }
  if (name.endsWith(".epub") || mime === "application/epub+zip") {
    return extractEpub(bytes, filename);
  }
  throw new IngestError("Unsupported file. Upload a PDF or EPUB.");
}

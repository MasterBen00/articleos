import { describe, expect, it } from "vitest";
import { parsePocketExport, parseCsvImport } from "./import-parsers";

describe("parsePocketExport", () => {
  it("extracts hrefs and titles from a Pocket HTML export", () => {
    const html = `
      <ul>
        <li><a href="https://a.com/one" time_added="1700000000" tags="ai,ml">First</a></li>
        <li><a href="https://b.com/two">Second</a></li>
      </ul>`;
    const out = parsePocketExport(html);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ url: "https://a.com/one", title: "First" });
    expect(out[1].url).toBe("https://b.com/two");
  });

  it("ignores non-http anchors and dedupes urls", () => {
    const html = `<a href="mailto:x@y.com">mail</a>
      <a href="https://a.com/x">X</a><a href="https://a.com/x">X again</a>`;
    const out = parsePocketExport(html);
    expect(out).toHaveLength(1);
    expect(out[0].url).toBe("https://a.com/x");
  });
});

describe("parseCsvImport", () => {
  it("reads URL + Title columns regardless of case/order (Instapaper-style)", () => {
    const csv = [
      "URL,Title,Selection,Folder,Timestamp",
      "https://x.com/a,Article A,,Unread,1700000000",
      'https://x.com/b,"Comma, in title",,Archive,1700000001',
    ].join("\n");
    const out = parseCsvImport(csv);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ url: "https://x.com/a", title: "Article A" });
    expect(out[1].title).toBe("Comma, in title");
  });

  it("finds a url column named differently (Readwise-style)", () => {
    const csv = ["Book Title,Source URL", "Some Title,https://r.com/z"].join("\n");
    const out = parseCsvImport(csv);
    expect(out).toHaveLength(1);
    expect(out[0].url).toBe("https://r.com/z");
  });

  it("returns [] when there is no url column", () => {
    expect(parseCsvImport("Name,Age\nBob,30")).toEqual([]);
  });

  it("skips rows without a valid http url", () => {
    const csv = ["url,title", "not-a-url,Nope", "https://ok.com,Yes"].join("\n");
    const out = parseCsvImport(csv);
    expect(out).toHaveLength(1);
    expect(out[0].url).toBe("https://ok.com");
  });
});

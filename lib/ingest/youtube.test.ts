import { describe, expect, it } from "vitest";
import { parseYoutubeId, transcriptXmlToText } from "./youtube";

describe("parseYoutubeId", () => {
  it("reads the id from common URL shapes", () => {
    expect(parseYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ?t=10")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(parseYoutubeId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(parseYoutubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("returns null for non-YouTube or malformed URLs", () => {
    expect(parseYoutubeId("https://example.com/watch?v=abc")).toBeNull();
    expect(parseYoutubeId("not a url")).toBeNull();
  });
});

describe("transcriptXmlToText", () => {
  it("joins text nodes and decodes entities", () => {
    const xml =
      '<transcript><text start="0" dur="1">Hello &amp; welcome</text>' +
      '<text start="1" dur="1">it&#39;s great</text></transcript>';
    expect(transcriptXmlToText(xml)).toBe("Hello & welcome it's great");
  });

  it("returns empty string when there are no text nodes", () => {
    expect(transcriptXmlToText("<transcript></transcript>")).toBe("");
  });
});

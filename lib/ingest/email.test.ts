import { describe, expect, it } from "vitest";
import { extractUrls, parseInboundEmail } from "./email";

describe("extractUrls", () => {
  it("finds http(s) urls, dedupes, and strips trailing punctuation", () => {
    const text =
      "Check https://a.com/x, and (https://b.com/y). Again https://a.com/x";
    expect(extractUrls(text)).toEqual(["https://a.com/x", "https://b.com/y"]);
  });

  it("returns [] when there are no urls", () => {
    expect(extractUrls("no links here")).toEqual([]);
  });
});

describe("parseInboundEmail", () => {
  it("normalizes SendGrid-style fields and extracts sender + urls", () => {
    const parsed = parseInboundEmail({
      from: "Reader <reader@example.com>",
      subject: "Save this",
      text: "Read https://news.com/story please",
    });
    expect(parsed.fromEmail).toBe("reader@example.com");
    expect(parsed.urls).toEqual(["https://news.com/story"]);
  });

  it("normalizes Postmark-style fields and reads urls from HTML", () => {
    const parsed = parseInboundEmail({
      From: "x@y.com",
      Subject: "fwd",
      HtmlBody: '<a href="https://h.com/a">link</a>',
    });
    expect(parsed.fromEmail).toBe("x@y.com");
    expect(parsed.urls).toContain("https://h.com/a");
  });

  it("lowercases the sender and handles missing bodies", () => {
    const parsed = parseInboundEmail({ from: "UP@Y.COM" });
    expect(parsed.fromEmail).toBe("up@y.com");
    expect(parsed.urls).toEqual([]);
  });
});

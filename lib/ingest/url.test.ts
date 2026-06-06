import { describe, it, expect } from "vitest";
import { normalizeUrl } from "./url";
import { IngestError } from "./errors";

describe("normalizeUrl", () => {
  it("accepts a valid https URL", () => {
    expect(normalizeUrl("https://example.com/post")).toBe(
      "https://example.com/post",
    );
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeUrl("  https://example.com/  ")).toBe(
      "https://example.com/",
    );
  });

  it("strips the hash fragment", () => {
    expect(normalizeUrl("https://example.com/post#section-2")).toBe(
      "https://example.com/post",
    );
  });

  it("rejects empty input", () => {
    expect(() => normalizeUrl("   ")).toThrow(IngestError);
  });

  it("rejects non-http(s) protocols", () => {
    expect(() => normalizeUrl("ftp://example.com")).toThrow(IngestError);
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow(IngestError);
  });

  it("rejects malformed URLs", () => {
    expect(() => normalizeUrl("not a url")).toThrow(IngestError);
  });
});

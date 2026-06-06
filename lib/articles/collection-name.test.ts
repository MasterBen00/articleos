import { describe, expect, it } from "vitest";
import { cleanCollectionName } from "./collection-name";

describe("cleanCollectionName", () => {
  it("trims and collapses whitespace", () => {
    expect(cleanCollectionName("  To  read   later ")).toBe("To read later");
  });

  it("caps the length", () => {
    const name = cleanCollectionName("a".repeat(200));
    expect(name).not.toBeNull();
    expect(name!.length).toBeLessThanOrEqual(80);
  });

  it("returns null for empty input", () => {
    expect(cleanCollectionName("")).toBeNull();
    expect(cleanCollectionName("   ")).toBeNull();
  });
});

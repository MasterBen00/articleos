import { describe, it, expect } from "vitest";
import { getAIProvider, isAIConfigured } from "./config";

describe("isAIConfigured", () => {
  it("is false without AI_MODEL", () => {
    expect(isAIConfigured({})).toBe(false);
    expect(isAIConfigured({ AI_MODEL: "  " })).toBe(false);
  });
  it("is true with AI_MODEL", () => {
    expect(isAIConfigured({ AI_MODEL: "llama3.2" })).toBe(true);
  });
});

describe("getAIProvider", () => {
  it("returns null when unconfigured", () => {
    expect(getAIProvider({})).toBeNull();
  });

  it("defaults to ollama with model set", () => {
    const p = getAIProvider({ AI_MODEL: "llama3.2" });
    expect(p?.name).toBe("ollama");
    expect(p?.model).toBe("llama3.2");
  });

  it("selects lmstudio when requested", () => {
    const p = getAIProvider({ AI_PROVIDER: "lmstudio", AI_MODEL: "qwen" });
    expect(p?.name).toBe("lmstudio");
  });

  it("falls back to ollama for an unknown provider name", () => {
    const p = getAIProvider({ AI_PROVIDER: "bogus", AI_MODEL: "m" });
    expect(p?.name).toBe("ollama");
  });
});

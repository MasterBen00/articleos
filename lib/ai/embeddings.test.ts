import { describe, it, expect, vi, afterEach } from "vitest";
import { OpenAICompatibleEmbedder } from "./embeddings";
import { AIError } from "./errors";

function mockFetch(impl: (url: string, init: RequestInit) => Response) {
  const spy = vi.fn((url: unknown, init: unknown) =>
    Promise.resolve(impl(String(url), (init ?? {}) as RequestInit)),
  );
  vi.stubGlobal("fetch", spy);
  return spy;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

const cfg = {
  name: "ollama",
  baseUrl: "http://localhost:11434/v1",
  model: "nomic-embed-text",
};

describe("OpenAICompatibleEmbedder", () => {
  it("posts to /embeddings and returns vectors in order", async () => {
    const spy = mockFetch(() =>
      json({ data: [{ embedding: [1, 2, 3] }, { embedding: [4, 5, 6] }] }),
    );
    const e = new OpenAICompatibleEmbedder(cfg);
    const out = await e.embed(["a", "b"]);

    expect(out).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:11434/v1/embeddings");
    const sent = JSON.parse(init.body as string);
    expect(sent.model).toBe("nomic-embed-text");
    expect(sent.input).toEqual(["a", "b"]);
  });

  it("short-circuits empty input without calling fetch", async () => {
    const spy = mockFetch(() => json({ data: [] }));
    const e = new OpenAICompatibleEmbedder(cfg);
    expect(await e.embed([])).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });

  it("throws AIError on a non-200", async () => {
    mockFetch(() => json({ error: "x" }, 500));
    const e = new OpenAICompatibleEmbedder(cfg);
    await expect(e.embed(["a"])).rejects.toBeInstanceOf(AIError);
  });

  it("throws AIError when the count doesn't match the inputs", async () => {
    mockFetch(() => json({ data: [{ embedding: [1, 2] }] }));
    const e = new OpenAICompatibleEmbedder(cfg);
    await expect(e.embed(["a", "b"])).rejects.toThrow(/unexpected/i);
  });
});

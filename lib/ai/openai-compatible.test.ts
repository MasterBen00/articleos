import { describe, it, expect, vi, afterEach } from "vitest";
import { OpenAICompatibleProvider } from "./openai-compatible";
import { AIError } from "./errors";

function mockFetchOnce(impl: (url: string, init: RequestInit) => Response) {
  const spy = vi.fn((url: unknown, init: unknown) =>
    Promise.resolve(impl(String(url), (init ?? {}) as RequestInit)),
  );
  vi.stubGlobal("fetch", spy);
  return spy;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("OpenAICompatibleProvider", () => {
  const config = {
    name: "ollama",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.2",
  };

  it("posts to /chat/completions with model and messages", async () => {
    const spy = mockFetchOnce(() =>
      jsonResponse({ choices: [{ message: { content: " Hello there " } }] }),
    );
    const provider = new OpenAICompatibleProvider(config);
    const out = await provider.complete([{ role: "user", content: "Hi" }]);

    expect(out).toBe("Hello there"); // trimmed
    expect(spy).toHaveBeenCalledTimes(1);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:11434/v1/chat/completions");
    expect(init.method).toBe("POST");
    const sent = JSON.parse(init.body as string);
    expect(sent.model).toBe("llama3.2");
    expect(sent.messages).toEqual([{ role: "user", content: "Hi" }]);
    expect(sent.stream).toBe(false);
  });

  it("sends an Authorization header only when an apiKey is set", async () => {
    const spy = mockFetchOnce(() =>
      jsonResponse({ choices: [{ message: { content: "x" } }] }),
    );
    const provider = new OpenAICompatibleProvider({
      ...config,
      apiKey: "sk-test",
    });
    await provider.complete([{ role: "user", content: "Hi" }]);
    const init = spy.mock.calls[0][1] as RequestInit;
    const headers = (init.headers ?? {}) as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk-test");
  });

  it("throws AIError on a non-200 response", async () => {
    mockFetchOnce(() => jsonResponse({ error: "boom" }, 500));
    const provider = new OpenAICompatibleProvider(config);
    await expect(
      provider.complete([{ role: "user", content: "Hi" }]),
    ).rejects.toBeInstanceOf(AIError);
  });

  it("throws AIError when the response has no content", async () => {
    mockFetchOnce(() => jsonResponse({ choices: [] }));
    const provider = new OpenAICompatibleProvider(config);
    await expect(
      provider.complete([{ role: "user", content: "Hi" }]),
    ).rejects.toThrow(/empty/i);
  });
});

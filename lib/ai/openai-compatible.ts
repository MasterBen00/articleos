import type { AIProvider, ChatMessage, CompleteOptions } from "./types";
import { AIError } from "./errors";

const DEFAULT_TIMEOUT_MS = 60_000;

export interface OpenAICompatibleConfig {
  name: string;
  baseUrl: string; // e.g. http://localhost:11434/v1
  model: string;
  apiKey?: string;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

/**
 * Adapter for any OpenAI-compatible chat-completions endpoint.
 * Covers Ollama (`/v1`), LM Studio (`/v1`), and hosted providers / gateways.
 */
export class OpenAICompatibleProvider implements AIProvider {
  readonly name: string;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;

  constructor(config: OpenAICompatibleConfig) {
    this.name = config.name;
    this.model = config.model;
    // Trim a trailing slash so we can join paths predictably.
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
  }

  async complete(
    messages: ChatMessage[],
    opts: CompleteOptions = {},
  ): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: opts.temperature ?? 0.2,
          ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
          stream: false,
        }),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIError(`AI request timed out (${this.name}).`);
      }
      throw new AIError(
        `Couldn't reach the AI provider (${this.name}). Is it running?`,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new AIError(
        `AI provider error (HTTP ${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}.`,
      );
    }

    let body: ChatCompletionResponse;
    try {
      body = (await res.json()) as ChatCompletionResponse;
    } catch {
      throw new AIError("AI provider returned an unreadable response.");
    }

    const content = body.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new AIError("AI provider returned an empty response.");
    }
    return content;
  }

  async *completeStream(
    messages: ChatMessage[],
    opts: CompleteOptions = {},
  ): AsyncIterable<string> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: opts.temperature ?? 0.2,
          ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
          stream: true,
        }),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIError(`AI request timed out (${this.name}).`);
      }
      throw new AIError(
        `Couldn't reach the AI provider (${this.name}). Is it running?`,
      );
    }

    if (!res.ok) {
      clearTimeout(timer);
      const detail = await res.text().catch(() => "");
      throw new AIError(
        `AI provider error (HTTP ${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}.`,
      );
    }

    if (!res.body) {
      clearTimeout(timer);
      throw new AIError("AI provider did not return a stream.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let split = buffer.indexOf("\n\n");
        while (split !== -1) {
          const rawEvent = buffer.slice(0, split);
          buffer = buffer.slice(split + 2);
          for (const token of parseStreamEvent(rawEvent)) {
            yield token;
          }
          split = buffer.indexOf("\n\n");
        }
      }

      if (buffer.trim()) {
        for (const token of parseStreamEvent(buffer)) {
          yield token;
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIError(`AI request timed out (${this.name}).`);
      }
      throw new AIError("AI stream failed before completion.");
    } finally {
      clearTimeout(timer);
      reader.releaseLock();
    }
  }
}

function parseStreamEvent(chunk: string): string[] {
  const tokens: string[] = [];
  const lines = chunk
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const json = JSON.parse(payload) as {
        choices?: Array<{
          delta?: { content?: string };
          message?: { content?: string };
        }>;
      };
      const content =
        json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content;
      if (content) tokens.push(content);
    } catch {
      // Ignore malformed non-data lines rather than failing the whole stream.
    }
  }

  return tokens;
}

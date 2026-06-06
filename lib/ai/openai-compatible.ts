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
}

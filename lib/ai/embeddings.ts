import { AIError } from "./errors";

const DEFAULT_TIMEOUT_MS = 60_000;

export interface Embedder {
  readonly name: string;
  readonly model: string;
  /** Embed one or more texts; returns one vector per input, in order. */
  embed(texts: string[]): Promise<number[][]>;
}

export interface EmbedderConfig {
  name: string;
  baseUrl: string;
  model: string;
  apiKey?: string;
  timeoutMs?: number;
}

interface EmbeddingsResponse {
  data?: Array<{ embedding?: number[] }>;
}

/**
 * Embeddings via any OpenAI-compatible `/embeddings` endpoint (Ollama, LM Studio,
 * hosted). Mirrors OpenAICompatibleProvider but for the embeddings capability.
 */
export class OpenAICompatibleEmbedder implements Embedder {
  readonly name: string;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeoutMs: number;

  constructor(config: EmbedderConfig) {
    this.name = config.name;
    this.model = config.model;
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/embeddings`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({ model: this.model, input: texts }),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIError(`Embedding request timed out (${this.name}).`);
      }
      throw new AIError(
        `Couldn't reach the embedding provider (${this.name}). Is it running?`,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new AIError(
        `Embedding provider error (HTTP ${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}.`,
      );
    }

    let body: EmbeddingsResponse;
    try {
      body = (await res.json()) as EmbeddingsResponse;
    } catch {
      throw new AIError("Embedding provider returned an unreadable response.");
    }

    const vectors = body.data?.map((d) => d.embedding);
    if (!vectors || vectors.length !== texts.length || vectors.some((v) => !v)) {
      throw new AIError("Embedding provider returned an unexpected response.");
    }
    return vectors as number[][];
  }
}

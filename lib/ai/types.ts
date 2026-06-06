export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface CompleteOptions {
  /** 0 = deterministic. Defaults to a low value for summarization. */
  temperature?: number;
  /** Soft cap on response length, passed through as max_tokens. */
  maxTokens?: number;
  /** Abort the request after this many ms. */
  timeoutMs?: number;
}

/**
 * Provider-agnostic AI interface — the stable seam the rest of the app depends
 * on. Implementations (Ollama, LM Studio, hosted) live behind this.
 */
export interface AIProvider {
  readonly name: string;
  readonly model: string;
  complete(messages: ChatMessage[], opts?: CompleteOptions): Promise<string>;
  completeStream(
    messages: ChatMessage[],
    opts?: CompleteOptions,
  ): AsyncIterable<string>;
}

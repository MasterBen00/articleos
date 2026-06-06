import type { AIProvider } from "./types";
import { OpenAICompatibleProvider } from "./openai-compatible";
import { OpenAICompatibleEmbedder, type Embedder } from "./embeddings";

type ProviderName = "ollama" | "lmstudio" | "openai";

const DEFAULT_BASE_URLS: Record<ProviderName, string | null> = {
  ollama: "http://localhost:11434/v1",
  lmstudio: "http://localhost:1234/v1",
  openai: "https://api.openai.com/v1",
};

function resolveProviderName(raw: string | undefined): ProviderName {
  const v = (raw ?? "ollama").toLowerCase();
  if (v === "ollama" || v === "lmstudio" || v === "openai") return v;
  return "ollama";
}

function resolveBaseUrl(
  env: Record<string, string | undefined>,
  name: ProviderName,
): string | null {
  return env.AI_BASE_URL?.trim() || DEFAULT_BASE_URLS[name];
}

/**
 * AI is considered configured once a model is named. Base URL falls back to the
 * provider default, so local setups only need `AI_MODEL`.
 */
export function isAIConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.AI_MODEL && env.AI_MODEL.trim());
}

/**
 * Build the configured AI provider from env, or return null when AI is not set
 * up (so features can degrade gracefully instead of throwing).
 */
export function getAIProvider(
  env: Record<string, string | undefined> = process.env,
): AIProvider | null {
  if (!isAIConfigured(env)) return null;

  const name = resolveProviderName(env.AI_PROVIDER);
  const baseUrl = resolveBaseUrl(env, name);
  if (!baseUrl) return null;

  return new OpenAICompatibleProvider({
    name,
    baseUrl,
    model: env.AI_MODEL!.trim(),
    apiKey: env.AI_API_KEY?.trim() || undefined,
  });
}

/** Embedding-based recommendations are enabled once an embed model is named. */
export function isEmbeddingConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(env.AI_EMBED_MODEL && env.AI_EMBED_MODEL.trim());
}

/** Build the configured embedder, or null when embeddings aren't set up. */
export function getEmbedder(
  env: Record<string, string | undefined> = process.env,
): Embedder | null {
  if (!isEmbeddingConfigured(env)) return null;

  const name = resolveProviderName(env.AI_PROVIDER);
  const baseUrl = resolveBaseUrl(env, name);
  if (!baseUrl) return null;

  return new OpenAICompatibleEmbedder({
    name,
    baseUrl,
    model: env.AI_EMBED_MODEL!.trim(),
    apiKey: env.AI_API_KEY?.trim() || undefined,
  });
}

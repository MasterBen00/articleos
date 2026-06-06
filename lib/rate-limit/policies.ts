import type { RateLimitPolicy } from "./core";

export const RATE_LIMITS = {
  signIn: {
    namespace: "auth:signin",
    limit: 10,
    windowMs: 10 * 60 * 1000,
    message: "Too many sign-in attempts. Please wait a few minutes and try again.",
  },
  signUp: {
    namespace: "auth:signup",
    limit: 5,
    windowMs: 10 * 60 * 1000,
    message: "Too many sign-up attempts. Please wait a few minutes and try again.",
  },
  ingest: {
    namespace: "ingest:add",
    limit: 30,
    windowMs: 10 * 60 * 1000,
    message: "You're saving articles too quickly. Please slow down and try again.",
  },
  bulkIngest: {
    namespace: "ingest:bulk",
    limit: 5,
    windowMs: 10 * 60 * 1000,
    message: "Too many bulk imports. Please wait a bit before trying again.",
  },
  ask: {
    namespace: "ai:ask",
    limit: 25,
    windowMs: 10 * 60 * 1000,
    message: "You've asked too many questions in a short time. Please try again soon.",
  },
  digest: {
    namespace: "ai:digest",
    limit: 10,
    windowMs: 10 * 60 * 1000,
    message: "Too many digest requests. Please try again in a few minutes.",
  },
  enrich: {
    namespace: "ai:enrich",
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Too many AI analysis requests. Please try again shortly.",
  },
  summary: {
    namespace: "ai:summary",
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Too many summary requests. Please try again shortly.",
  },
  feeds: {
    namespace: "feeds:mutate",
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Too many feed updates. Please try again in a few minutes.",
  },
} satisfies Record<string, RateLimitPolicy>;

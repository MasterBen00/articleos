/**
 * Error from the AI layer. `kind` distinguishes "not set up" from "the call
 * failed", so callers can show the right message.
 */
export class AIError extends Error {
  readonly kind: "config" | "request";

  constructor(message: string, kind: "config" | "request" = "request") {
    super(message);
    this.name = "AIError";
    this.kind = kind;
  }
}

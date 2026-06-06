/**
 * Typed error for the ingestion pipeline so the UI can show a clear,
 * user-facing message instead of a raw stack trace.
 */
export class IngestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IngestError";
  }
}

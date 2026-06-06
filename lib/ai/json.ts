/**
 * Best-effort extraction of the first JSON value from an LLM response.
 * Handles ```json fenced blocks and leading/trailing prose. Returns the parsed
 * value, or null if nothing parseable is found.
 *
 * Local models often wrap JSON in prose or code fences; this is tolerant of that.
 */
export function extractJson<T = unknown>(text: string): T | null {
  if (!text) return null;

  // Prefer a fenced ```json ... ``` (or plain ``` ... ```) block.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates: string[] = [];
  if (fence) candidates.push(fence[1].trim());

  // Otherwise, slice from the first { or [ to the last matching } or ].
  const firstObj = text.indexOf("{");
  const firstArr = text.indexOf("[");
  const start =
    firstObj === -1
      ? firstArr
      : firstArr === -1
        ? firstObj
        : Math.min(firstObj, firstArr);
  if (start !== -1) {
    const lastObj = text.lastIndexOf("}");
    const lastArr = text.lastIndexOf("]");
    const end = Math.max(lastObj, lastArr);
    if (end > start) candidates.push(text.slice(start, end + 1).trim());
  }

  // The whole string as a last resort.
  candidates.push(text.trim());

  for (const c of candidates) {
    try {
      return JSON.parse(c) as T;
    } catch {
      // try next candidate
    }
  }
  return null;
}

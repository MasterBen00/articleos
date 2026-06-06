const MAX_TITLE = 60;

/** A short, human-friendly conversation title derived from the first question. */
export function deriveConversationTitle(question: string): string {
  const clean = question.replace(/\s+/g, " ").trim();
  if (!clean) return "New conversation";
  if (clean.length <= MAX_TITLE) return clean;
  return `${clean.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

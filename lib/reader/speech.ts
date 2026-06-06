/** Pure text-chunking for speech synthesis (Slice 20).
 * Engines cap utterance length and stall on very long strings, so split text
 * into <= maxLen chunks, preferring sentence boundaries, then words. */
export function chunkForSpeech(text: string, maxLen = 240): string[] {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const sentences = clean.match(/[^.!?]+[.!?]*\s*/g) ?? [clean];
  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    const t = current.trim();
    if (t) chunks.push(t);
    current = "";
  };

  for (const sentence of sentences) {
    const s = sentence.trim();
    if (!s) continue;

    if (s.length > maxLen) {
      // Sentence itself too long → flush, then split by words.
      pushCurrent();
      let line = "";
      for (const word of s.split(" ")) {
        if (line && (line.length + 1 + word.length) > maxLen) {
          chunks.push(line);
          line = "";
        }
        line = line ? `${line} ${word}` : word;
      }
      if (line) chunks.push(line);
      continue;
    }

    if (current && (current.length + 1 + s.length) > maxLen) pushCurrent();
    current = current ? `${current} ${s}` : s;
  }
  pushCurrent();
  return chunks;
}

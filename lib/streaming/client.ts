export interface SSEEventPayload {
  event: string;
  data: unknown;
}

function parseEventBlock(block: string): SSEEventPayload | null {
  const lines = block.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return null;

  let event = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim() || "message";
      continue;
    }

    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (dataLines.length === 0) return null;

  const raw = dataLines.join("\n");
  try {
    return { event, data: JSON.parse(raw) };
  } catch {
    return { event, data: raw };
  }
}

export async function readSSE(
  response: Response,
  onEvent: (payload: SSEEventPayload) => void,
) {
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail || `Streaming request failed with ${response.status}.`);
  }

  if (!response.body) {
    throw new Error("Streaming response did not include a body.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");

      while (boundary !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const parsed = parseEventBlock(block);
        if (parsed) onEvent(parsed);
        boundary = buffer.indexOf("\n\n");
      }
    }

    if (buffer.trim()) {
      const parsed = parseEventBlock(buffer);
      if (parsed) onEvent(parsed);
    }
  } finally {
    reader.releaseLock();
  }
}

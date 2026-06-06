import { highlightMarkClass } from "./colors";

interface HighlightLike {
  id: string;
  quote: string;
  color?: string;
}

interface TextPosition {
  nodeIndex: number;
  offset: number;
}

interface NodeSlice {
  highlightId: string;
  nodeIndex: number;
  startOffset: number;
  endOffset: number;
}

function normalizeForMatch(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function collectTextNodes(root: DocumentFragment) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    nodes.push(current as Text);
    current = walker.nextNode();
  }
  return nodes;
}

function buildNormalizedIndex(textNodes: Text[]) {
  let normalizedText = "";
  const positions: TextPosition[] = [];
  let previousWasSpace = true;

  for (let nodeIndex = 0; nodeIndex < textNodes.length; nodeIndex += 1) {
    const value = textNodes[nodeIndex]?.data ?? "";

    for (let offset = 0; offset < value.length; offset += 1) {
      const char = value[offset] ?? "";
      const isWhitespace = /\s/.test(char);

      if (isWhitespace) {
        if (!previousWasSpace) {
          normalizedText += " ";
          positions.push({ nodeIndex, offset });
          previousWasSpace = true;
        }
        continue;
      }

      normalizedText += char;
      positions.push({ nodeIndex, offset });
      previousWasSpace = false;
    }
  }

  if (normalizedText.endsWith(" ")) {
    normalizedText = normalizedText.slice(0, -1);
    positions.pop();
  }

  return { normalizedText, positions };
}

function findAvailableMatch(
  haystack: string,
  needle: string,
  usedRanges: Array<{ start: number; end: number }>,
) {
  let index = haystack.indexOf(needle);

  while (index !== -1) {
    const end = index + needle.length;
    const overlaps = usedRanges.some(
      (range) => index < range.end && end > range.start,
    );
    if (!overlaps) return { start: index, end };
    index = haystack.indexOf(needle, index + 1);
  }

  return null;
}

function slicesForMatch(
  highlightId: string,
  positions: TextPosition[],
  start: number,
  end: number,
) {
  const slices: NodeSlice[] = [];
  if (start >= end || !positions[start]) return slices;

  let currentNodeIndex = positions[start]!.nodeIndex;
  let startOffset = positions[start]!.offset;
  let previous = positions[start]!;

  for (let index = start + 1; index < end; index += 1) {
    const position = positions[index];
    if (!position) continue;

    const contiguous =
      position.nodeIndex === previous.nodeIndex &&
      position.offset === previous.offset + 1;

    if (!contiguous) {
      slices.push({
        highlightId,
        nodeIndex: currentNodeIndex,
        startOffset,
        endOffset: previous.offset + 1,
      });
      currentNodeIndex = position.nodeIndex;
      startOffset = position.offset;
    }

    previous = position;
  }

  slices.push({
    highlightId,
    nodeIndex: currentNodeIndex,
    startOffset,
    endOffset: previous.offset + 1,
  });

  return slices;
}

function wrapSlice(node: Text, slice: NodeSlice, color: string | undefined) {
  if (slice.endOffset <= slice.startOffset) return;

  const selectedTail = node.splitText(slice.endOffset);
  const selectedText = node.splitText(slice.startOffset);
  const mark = node.ownerDocument.createElement("mark");
  mark.setAttribute("data-inline-highlight", "true");
  mark.setAttribute("data-highlight-id", slice.highlightId);
  mark.className = highlightMarkClass(color);
  mark.appendChild(selectedText);
  selectedTail.parentNode?.insertBefore(mark, selectedTail);
}

export function decorateArticleHtml(html: string, highlights: HighlightLike[]) {
  if (!html || highlights.length === 0) return html;

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${html}</body>`, "text/html");
  const fragment = doc.createDocumentFragment();

  while (doc.body.firstChild) {
    fragment.appendChild(doc.body.firstChild);
  }

  const textNodes = collectTextNodes(fragment);
  const { normalizedText, positions } = buildNormalizedIndex(textNodes);
  const usedRanges: Array<{ start: number; end: number }> = [];
  const slicesByNode = new Map<number, NodeSlice[]>();
  const colorById = new Map<string, string | undefined>(
    highlights.map((h) => [h.id, h.color]),
  );

  for (const highlight of highlights) {
    const needle = normalizeForMatch(highlight.quote);
    if (!needle) continue;

    const match = findAvailableMatch(normalizedText, needle, usedRanges);
    if (!match) continue;

    usedRanges.push(match);

    for (const slice of slicesForMatch(highlight.id, positions, match.start, match.end)) {
      const existing = slicesByNode.get(slice.nodeIndex) ?? [];
      existing.push(slice);
      slicesByNode.set(slice.nodeIndex, existing);
    }
  }

  for (const [nodeIndex, slices] of slicesByNode.entries()) {
    const node = textNodes[nodeIndex];
    if (!node?.parentNode) continue;

    slices
      .slice()
      .sort((left, right) => right.startOffset - left.startOffset)
      .forEach((slice) => wrapSlice(node, slice, colorById.get(slice.highlightId)));
  }

  const container = doc.createElement("div");
  container.appendChild(fragment);
  return container.innerHTML;
}

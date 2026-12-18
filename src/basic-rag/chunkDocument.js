// Max characters per chunk (~500 tokens), well under OpenAI's 8192-token input limit.
const MAX_CHARS = 2000;

export function chunkDocument(text, maxChars = MAX_CHARS) {
  return text
    .trim()
    .split("\n\n")
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0)
    .flatMap((chunk) => splitLongChunk(chunk, maxChars));
}

// Split an oversized paragraph on line breaks, falling back to a hard cut.
function splitLongChunk(chunk, maxChars) {
  if (chunk.length <= maxChars) return [chunk];

  const pieces = [];
  let current = "";
  for (const line of chunk.split("\n")) {
    if (current && current.length + line.length + 1 > maxChars) {
      pieces.push(current);
      current = "";
    }
    current = current ? `${current}\n${line}` : line;
    while (current.length > maxChars) {
      pieces.push(current.slice(0, maxChars));
      current = current.slice(maxChars);
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

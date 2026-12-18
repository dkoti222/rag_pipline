export function buildContext(chunks) {
  return chunks
    .map((chunk) => {
      const { text, file_path, paragraphIndex } = chunk.payload;
      return `File: ${file_path} - Paragraph ${paragraphIndex} - ${text}`;
    })
    .join("\n\n");
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { extractText } from "unpdf";
import mammoth from "mammoth";

// Read any supported file as plain text. Paragraphs are separated by a
// blank line, which is what chunkDocument splits on.
export async function loadDocument(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".pdf") {
    const { text: pages } = await extractText(new Uint8Array(await readFile(filePath)));
    return pages.map((page) => page.trim()).filter(Boolean).join("\n\n");
  }

  if (extension === ".docx") {
    const { value } = await mammoth.extractRawText({ path: filePath });
    return value;
  }

  return readFile(filePath, "utf8");
}

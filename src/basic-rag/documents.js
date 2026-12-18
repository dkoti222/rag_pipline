import { readdir } from "node:fs/promises";
import path from "node:path";
import { DOCS_DIR, ALLOWED_EXTENSIONS } from "./config.js";

export function isAllowedFile(fileName) {
  return ALLOWED_EXTENSIONS.includes(path.extname(fileName).toLowerCase());
}

// Path stored in Qdrant and used by BM25, e.g. "./src/docs/sam.txt".
export function documentPath(fileName) {
  return `${DOCS_DIR}/${fileName}`;
}

export async function listDocumentNames() {
  const names = await readdir(DOCS_DIR);
  return names.filter(isAllowedFile).sort();
}

export async function listDocumentPaths() {
  return (await listDocumentNames()).map(documentPath);
}

import { loadDocument } from "./loadDocument.js";
import { chunkDocument } from "./chunkDocument.js";
import { createEmbeddings } from "./createEmbeddings.js";
import { storeEmbeddings, deleteDocumentPoints } from "./storeEmbeddings.js";

// Chunk, embed and store one file in Qdrant, replacing any earlier
// version of it. maxChunks > 0 only embeds the first N chunks.
export async function indexDocument(filePath, { maxChunks = 0 } = {}) {
  const allChunks = chunkDocument(await loadDocument(filePath));
  const chunks = maxChunks > 0 ? allChunks.slice(0, maxChunks) : allChunks;

  const embeddings = chunks.length ? await createEmbeddings(chunks) : [];

  // Remove old points first, so a shorter new version leaves no stale chunks.
  await deleteDocumentPoints(filePath);
  if (chunks.length) await storeEmbeddings(filePath, chunks, embeddings);

  return { stored: chunks.length, total: allChunks.length };
}

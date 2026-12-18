import "dotenv/config";
import { createHash } from "node:crypto";
import { QdrantClient } from "@qdrant/js-client-rest";
import { VECTOR_DIMENSION, COLLECTION_NAME } from "./config.js";

const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});

let collectionReady = null;

// Create the collection if needed, plus a keyword index on file_path
// (Qdrant Cloud requires an index to filter or delete by a field).
// Runs once per process.
function ensureCollection() {
  collectionReady ??= (async () => {
    const { exists } = await qdrant.collectionExists(COLLECTION_NAME);
    if (!exists) {
      await qdrant.createCollection(COLLECTION_NAME, {
        vectors: { size: VECTOR_DIMENSION, distance: "Cosine" },
      });
    }
    await qdrant.createPayloadIndex(COLLECTION_NAME, {
      field_name: "file_path",
      field_schema: "keyword",
      wait: true,
    });
  })().catch((error) => {
    collectionReady = null;
    throw error;
  });
  return collectionReady;
}

// Same file + paragraph always gives the same id, so re-indexing
// overwrites existing points instead of adding duplicates.
function pointId(filePath, paragraphIndex) {
  const hex = createHash("sha256")
    .update(`${filePath}#${paragraphIndex}`)
    .digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export async function storeEmbeddings(filePath, chunks, embeddings) {
  await ensureCollection();

  const points = chunks.map((chunk, index) => ({
    id: pointId(filePath, index + 1),
    vector: embeddings[index],
    payload: {
      text: chunk,
      file_path: filePath,
      paragraphIndex: index + 1,
    },
  }));

  // wait: true so the new chunks are searchable as soon as this returns.
  await qdrant.upsert(COLLECTION_NAME, { wait: true, points });
}

// Remove every chunk of one file from Qdrant.
export async function deleteDocumentPoints(filePath) {
  await ensureCollection();
  await qdrant.delete(COLLECTION_NAME, {
    wait: true,
    filter: { must: [{ key: "file_path", match: { value: filePath } }] },
  });
}

import "dotenv/config";
import { createHash } from "node:crypto";
import { QdrantClient } from "@qdrant/js-client-rest";
import { VECTOR_DIMENSION, COLLECTION_NAME } from "./config.js";

const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});

async function ensureCollection() {
  const { exists } = await qdrant.collectionExists(COLLECTION_NAME);
  if (!exists) {
    await qdrant.createCollection(COLLECTION_NAME, {
      vectors: { size: VECTOR_DIMENSION, distance: "Cosine" },
    });
  }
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

  await qdrant.upsert(COLLECTION_NAME, { points });
}

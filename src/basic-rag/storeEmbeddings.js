import "dotenv/config";
import { randomUUID } from "node:crypto";
import { QdrantClient } from "@qdrant/js-client-rest";
import { VECTOR_DIMENSION } from "./config.js";

const COLLECTION = "people";

const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});

async function ensureCollection() {
  const { exists } = await qdrant.collectionExists(COLLECTION);
  if (!exists) {
    await qdrant.createCollection(COLLECTION, {
      vectors: { size: VECTOR_DIMENSION, distance: "Cosine" },
    });
  }
}

export async function storeEmbeddings(filePath, chunks, embeddings) {
  await ensureCollection();

  const points = chunks.map((chunk, index) => ({
    id: randomUUID(),
    vector: embeddings[index],
    payload: {
      text: chunk,
      file_path: filePath,
      paragraphIndex: index + 1,
    },
  }));

  await qdrant.upsert(COLLECTION, { points });
}

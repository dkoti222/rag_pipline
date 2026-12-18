import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";
import { COLLECTION_NAME } from "./config.js";

const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});

export async function retrieveChunks(embedding, limit = 3) {
  const results = await qdrant.query(COLLECTION_NAME, {
    query: embedding,
    with_payload: true,
    limit,
  });
  return results.points;
}

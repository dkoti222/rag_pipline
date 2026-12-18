import { loadDocument } from "./laodDocument.js";
import { chunkDocument } from "./chunkDocument.js";
import { createEmbeddings } from "./createEmbeddings.js";
import { storeEmbeddings } from "./storeEmbeddings.js";

const filePath = "./src/docs/sam.txt";

// For testing: only embed the first N chunks to save API credits.
// Set MAX_CHUNKS=0 to embed everything, e.g. `MAX_CHUNKS=0 npm run index`.
const MAX_CHUNKS = Number(process.env.MAX_CHUNKS ?? 10);

const data = await loadDocument(filePath);
const allChunks = chunkDocument(data);
const chunks = MAX_CHUNKS > 0 ? allChunks.slice(0, MAX_CHUNKS) : allChunks;

const embeddings = await createEmbeddings(chunks);
await storeEmbeddings(filePath, chunks, embeddings);

console.log(`Stored ${chunks.length} of ${allChunks.length} chunks from ${filePath}`);

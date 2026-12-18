import { indexDocument } from "./indexDocument.js";
import { listDocumentPaths } from "./documents.js";

// For testing: only embed the first N chunks of each file.
// Set MAX_CHUNKS=0 to embed everything, e.g. `MAX_CHUNKS=0 npm run index`.
const MAX_CHUNKS = Number(process.env.MAX_CHUNKS ?? 10);

for (const filePath of await listDocumentPaths()) {
  const { stored, total } = await indexDocument(filePath, { maxChunks: MAX_CHUNKS });
  console.log(`Stored ${stored} of ${total} chunks from ${filePath}`);
}

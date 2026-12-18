import { createEmbeddings } from "./createEmbeddings.js";
import { retrieveChunks } from "./retrieveChunks.js";
import { buildContext } from "./buildContext.js";
import { generateResponse } from "./generateResponse.js";
import { retrieveBM25 } from "./retrieveBM25.js";
import { rrf } from "./rrf.js";

// How many candidates each retriever returns before fusion,
// and how many fused chunks go into the prompt.
const CANDIDATES = 7;
const TOP_N = 3;

const query = process.argv.slice(2).join(" ") || "Who studied at Bryanston High School?";

const [bm25Chunks, vectorChunks] = await Promise.all([
  retrieveBM25(query, CANDIDATES),
  createEmbeddings([query]).then(([embedding]) => retrieveChunks(embedding, CANDIDATES)),
]);

const relevantChunks = rrf([vectorChunks, bm25Chunks], TOP_N);
const context = buildContext(relevantChunks);
const response = await generateResponse(query, context);

console.log("RESPONSE:", response);

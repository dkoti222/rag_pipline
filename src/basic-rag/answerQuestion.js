import path from "node:path";
import { createEmbeddings } from "./createEmbeddings.js";
import { retrieveChunks } from "./retrieveChunks.js";
import { retrieveBM25 } from "./retrieveBM25.js";
import { rrf } from "./rrf.js";
import { buildContext } from "./buildContext.js";
import { generateResponse } from "./generateResponse.js";

// How many candidates each retriever returns before fusion,
// and how many fused chunks go into the prompt.
const CANDIDATES = 7;
const TOP_N = 3;

// Hybrid RAG: BM25 + vector search, fused with RRF, then answered by the LLM.
export async function answerQuestion(question) {
  const [bm25Chunks, vectorChunks] = await Promise.all([
    retrieveBM25(question, CANDIDATES),
    createEmbeddings([question]).then(([embedding]) =>
      retrieveChunks(embedding, CANDIDATES),
    ),
  ]);

  const chunks = rrf([vectorChunks, bm25Chunks], TOP_N);
  const answer = await generateResponse(question, buildContext(chunks));

  const sources = chunks.map(({ payload }) => ({
    file: path.basename(payload.file_path),
    paragraph: payload.paragraphIndex,
    text: payload.text,
  }));

  return { answer, sources };
}

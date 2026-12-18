import { chunkDocument } from "./chunkDocument.js";
import { listDocumentPaths } from "./documents.js";
import { loadDocument } from "./loadDocument.js";
import { tokenizeText } from "./tokenizeText.js";

const K1 = 1.2;
const B = 0.75;

// Build the in-memory index once and reuse it for every query.
let indexPromise = null;

// Call after adding or removing a document so the next query rebuilds the index.
export function resetBM25Index() {
  indexPromise = null;
}

async function buildIndex() {
  const chunks = [];

  for (const filePath of await listDocumentPaths()) {
    const paragraphs = chunkDocument(await loadDocument(filePath));
    for (const [index, text] of paragraphs.entries()) {
      const tokens = tokenizeText(text);
      const termFreqs = new Map();
      for (const token of tokens) {
        termFreqs.set(token, (termFreqs.get(token) ?? 0) + 1);
      }
      chunks.push({
        // Same payload shape as the Qdrant points, so RRF and buildContext
        // treat results from both retrievers the same way.
        payload: { text, file_path: filePath, paragraphIndex: index + 1 },
        length: tokens.length,
        termFreqs,
      });
    }
  }

  const docFreqs = new Map();
  for (const { termFreqs } of chunks) {
    for (const term of termFreqs.keys()) {
      docFreqs.set(term, (docFreqs.get(term) ?? 0) + 1);
    }
  }

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const avgdl = chunks.length ? totalLength / chunks.length : 0;

  return { chunks, docFreqs, avgdl };
}

export async function retrieveBM25(query, limit = 7) {
  // If building fails, forget it so the next query tries again.
  indexPromise ??= buildIndex().catch((error) => {
    indexPromise = null;
    throw error;
  });
  const { chunks, docFreqs, avgdl } = await indexPromise;

  const N = chunks.length;
  const termWeights = [...new Set(tokenizeText(query))].map((term) => {
    const df = docFreqs.get(term) ?? 0;
    return { term, idf: Math.log(1 + (N - df + 0.5) / (df + 0.5)) };
  });

  const scored = chunks.map(({ payload, length, termFreqs }) => {
    const lengthNorm = 1 - B + B * (length / avgdl);
    let score = 0;
    for (const { term, idf } of termWeights) {
      const tf = termFreqs.get(term) ?? 0;
      if (tf === 0) continue;
      score += (idf * tf * (K1 + 1)) / (tf + K1 * lengthNorm);
    }
    return { payload, score };
  });

  return scored
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

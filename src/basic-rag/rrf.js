// Reciprocal Rank Fusion: merge several ranked result lists into one.
// Each result scores 1 / (c + rank) in every list it appears in.
const RRF_CONSTANT = 60;

export function rrf(resultLists, topN = 3) {
  const fused = new Map();

  for (const results of resultLists) {
    results.forEach(({ payload }, index) => {
      const rank = index + 1;
      const key = `${payload.file_path}#${payload.paragraphIndex}`;

      if (!fused.has(key)) fused.set(key, { payload, score: 0 });
      fused.get(key).score += 1 / (RRF_CONSTANT + rank);
    });
  }

  return [...fused.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

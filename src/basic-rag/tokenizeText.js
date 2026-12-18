const EN_STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "for",
  "if",
  "in",
  "into",
  "is",
  "it",
  "no",
  "not",
  "of",
  "on",
  "or",
  "such",
  "that",
  "the",
  "their",
  "then",
  "there",
  "these",
  "they",
  "this",
  "to",
  "was",
  "will",
  "with",
  "who",
  "his",
  "he",
]);

const segmenter = new Intl.Segmenter("en", { granularity: "word" });

export function tokenizeText(
  text,
  { removeStopwords = true, stemmer = null } = {},
) {
  // 1. Unicode normalize (NFKD) & strip diacritics/accents (e.g., "café" -> "cafe")
  const normalized = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const tokens = [];

  // 2. Segment into clean word tokens (ignores whitespace and punctuation)
  for (const { segment, isWordLike } of segmenter.segment(normalized)) {
    if (!isWordLike || segment.length < 2) continue;
    if (removeStopwords && EN_STOPWORDS.has(segment)) continue;

    // 3. Optional stemming (e.g., pass Porter/Snowball stemmer function)
    const term = stemmer ? stemmer(segment) : segment;
    if (term.length >= 2) {
      tokens.push(term);
    }
  }

  return tokens;
}

// Example:
//tokenizeText("The runners' shoes were covered in café dust!");
// Output (without stemmer): ['runners', 'shoes', 'were', 'covered', 'cafe', 'dust']
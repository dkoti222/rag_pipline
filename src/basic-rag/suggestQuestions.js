import { llm } from "./llmClient.js";
import { CHAT_MODEL_NAME } from "./config.js";

// How much of the document the model reads to come up with questions.
const SAMPLE_CHARS = 4000;

// Ask the LLM for a few short questions that this document can answer.
export async function suggestQuestions(text, count = 2) {
  const sample = text.slice(0, SAMPLE_CHARS);
  if (!sample.trim()) return [];

  const response = await llm.chat.completions.create({
    model: CHAT_MODEL_NAME,
    messages: [
      {
        role: "system",
        content: `You write example questions for a document search app.
Write exactly ${count} short, specific questions (at most 12 words each) that the document below clearly answers.
Output only the questions, one per line, with no numbering, quotes or extra text.`,
      },
      { role: "user", content: sample },
    ],
  });

  return (response.choices[0].message.content ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^["']|["']$/g, "").trim())
    .filter((line) => line.endsWith("?") && line.length <= 120)
    .slice(0, count);
}

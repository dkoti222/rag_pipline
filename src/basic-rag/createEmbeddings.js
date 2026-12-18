import { llm } from "./llmClient.js";
import { LLM_PROVIDER, VECTOR_DIMENSION, EMBEDDING_MODEL_NAME } from "./config.js";

export async function createEmbeddings(chunks) {
  const response = await llm.embeddings.create({
    model: EMBEDDING_MODEL_NAME,
    input: chunks,
    encoding_format: "float",
    // Only OpenAI lets you pick the size; Ollama models have a fixed size.
    ...(LLM_PROVIDER === "openai" && { dimensions: VECTOR_DIMENSION }),
  });
  return response.data.map((item) => item.embedding);
}

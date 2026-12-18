import "dotenv/config";

// Which AI provider to use for embeddings and answers.
// Set LLM_PROVIDER=openai in .env to switch back to OpenAI.
const PROVIDERS = {
  ollama: {
    baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
    apiKey: "ollama", // Ollama ignores the key, but the OpenAI client requires one.
    embeddingModel: "nomic-embed-text",
    vectorDimension: 768,
    chatModel: "qwen2.5:7b",
    collection: "people_ollama",
  },
  openai: {
    baseURL: undefined,
    apiKey: process.env.OPENAI_API_KEY,
    embeddingModel: "text-embedding-3-small",
    vectorDimension: 1536,
    chatModel: "gpt-6-luna",
    collection: "people",
  },
};

export const LLM_PROVIDER = process.env.LLM_PROVIDER ?? "ollama";
export const PROVIDER = PROVIDERS[LLM_PROVIDER];
if (!PROVIDER) {
  throw new Error(
    `Unknown LLM_PROVIDER "${LLM_PROVIDER}". Use one of: ${Object.keys(PROVIDERS).join(", ")}`,
  );
}

// Each provider gets its own Qdrant collection, because their
// embeddings have different sizes and can't be mixed.
export const VECTOR_DIMENSION = PROVIDER.vectorDimension;
export const EMBEDDING_MODEL_NAME = PROVIDER.embeddingModel;
export const CHAT_MODEL_NAME = PROVIDER.chatModel;
export const COLLECTION_NAME = PROVIDER.collection;

// Every .txt / .md / .pdf / .docx file in this folder is part of the knowledge base.
// Paths are relative to the project root, so run scripts from there.
export const DOCS_DIR = "./src/docs";
export const ALLOWED_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"];

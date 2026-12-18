import OpenAI from "openai";
import "dotenv/config";
import { VECTOR_DIMENSION ,EMBEDDING_MODEL_NAME} from "./config.js";


const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function createEmbeddings(chunks) {
  const response = await openai.embeddings.create({
    model:EMBEDDING_MODEL_NAME,
    input: chunks,
    encoding_format: "float",
    dimensions: VECTOR_DIMENSION,
  });
  return response.data.map((item) => item.embedding);
}

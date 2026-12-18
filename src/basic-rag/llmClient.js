import OpenAI from "openai";
import { PROVIDER } from "./config.js";

// Ollama speaks the same API as OpenAI, so one client works for both.
export const llm = new OpenAI({
  baseURL: PROVIDER.baseURL,
  apiKey: PROVIDER.apiKey,
});

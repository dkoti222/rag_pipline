import { llm } from "./llmClient.js";
import { CHAT_MODEL_NAME } from "./config.js";

const INSTRUCTIONS = `You are a helpful AI assistant that answers questions using given user query and context.
If the answer is not in the context then please politely say that the knowledge base does not have an answer and also don't give any source info or refernces to file name or paragraphs.
Do NOT EVER ANSWER OUT OF CONTEXT.
Write the answer in basic plain english.
Along with the answer, always give information about the file and paragraphs where the answer exist, this information is availabe in the context.
If the answer lies in multiple files and paragraphs include both of them.`;

// Chat Completions works with both OpenAI and Ollama.
export async function generateResponse(userQuery, context) {
  const response = await llm.chat.completions.create({
    model: CHAT_MODEL_NAME,
    messages: [
      { role: "system", content: INSTRUCTIONS },
      { role: "user", content: `Question: ${userQuery}\n\nContext:\n${context}` },
    ],
  });
  return response.choices[0].message.content;
}

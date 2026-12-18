import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { loadDocument } from "../basic-rag/loadDocument.js";
import { suggestQuestions } from "../basic-rag/suggestQuestions.js";
import { documentPath, listDocumentNames } from "../basic-rag/documents.js";

// Suggested questions per document, generated once and saved here.
const DATA_DIR = "./data";
const STORE_PATH = `${DATA_DIR}/suggestions.json`;

let store = null; // { "file.pdf": ["Question?", ...] }
let queue = Promise.resolve(); // generate one document at a time

async function loadStore() {
  if (store) return store;
  try {
    store = JSON.parse(await readFile(STORE_PATH, "utf8"));
  } catch {
    store = {};
  }
  return store;
}

async function saveStore() {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

// Generate questions for one document in the background.
export function generateSuggestions(name) {
  queue = queue.then(async () => {
    try {
      const questions = await suggestQuestions(await loadDocument(documentPath(name)));
      (await loadStore())[name] = questions;
      await saveStore();
      console.log(`Suggested questions for ${name}:`, questions);
    } catch (error) {
      console.error(`Could not suggest questions for ${name}:`, error.message);
    }
  });
  return queue;
}

export async function removeSuggestions(name) {
  delete (await loadStore())[name];
  await saveStore();
}

// Fill in questions for any document that doesn't have them yet.
export async function generateMissingSuggestions() {
  const saved = await loadStore();
  for (const name of await listDocumentNames()) {
    if (!saved[name]) generateSuggestions(name);
  }
}

// Up to `limit` questions, newest documents first, one per document
// before taking a second one from any document.
export async function getSuggestions(limit = 3) {
  const saved = await loadStore();
  const names = await listDocumentNames();
  const withTimes = await Promise.all(
    names.map(async (name) => ({ name, time: (await stat(documentPath(name))).mtimeMs })),
  );
  const newestFirst = withTimes.sort((a, b) => b.time - a.time).map((d) => d.name);

  const questions = [];
  for (let round = 0; questions.length < limit; round++) {
    let added = false;
    for (const name of newestFirst) {
      const question = saved[name]?.[round];
      if (question && questions.length < limit) {
        questions.push(question);
        added = true;
      }
    }
    if (!added) break;
  }
  return questions;
}

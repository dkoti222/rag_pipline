import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { writeFile, unlink, stat } from "node:fs/promises";
import { answerQuestion } from "../basic-rag/answerQuestion.js";
import { indexDocument } from "../basic-rag/indexDocument.js";
import { chunkDocument } from "../basic-rag/chunkDocument.js";
import { loadDocument } from "../basic-rag/loadDocument.js";
import { deleteDocumentPoints } from "../basic-rag/storeEmbeddings.js";
import { resetBM25Index } from "../basic-rag/retrieveBM25.js";
import { isAllowedFile, documentPath, listDocumentNames } from "../basic-rag/documents.js";
import { ALLOWED_EXTENSIONS, LLM_PROVIDER } from "../basic-rag/config.js";
import {
  generateMissingSuggestions,
  generateSuggestions,
  getSuggestions,
  removeSuggestions,
} from "./suggestions.js";

const PORT = Number(process.env.PORT ?? 3000);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_QUESTION_LENGTH = 500;

// Login is handled inside the mobile app with test users, so this API has
// no authentication. Only run it on your own computer / home Wi-Fi.
const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

// Keep only a plain file name: no folders, no "..", no odd characters.
function safeFileName(name) {
  return path.basename(name ?? "").replace(/[^\w.\-]/g, "_");
}

app.get("/health", (req, res) => {
  res.json({ ok: true, provider: LLM_PROVIDER });
});

// Ask a question about the uploaded documents.
app.post("/ask", async (req, res) => {
  const question = String(req.body?.question ?? "").trim();
  if (!question) {
    return res.status(400).json({ error: "Please type a question." });
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return res
      .status(400)
      .json({ error: `Questions can be at most ${MAX_QUESTION_LENGTH} characters.` });
  }
  res.json(await answerQuestion(question));
});

// See which documents are in the knowledge base.
app.get("/documents", async (req, res) => {
  const documents = await Promise.all(
    (await listDocumentNames()).map(async (name) => {
      const filePath = documentPath(name);
      const [text, info] = await Promise.all([loadDocument(filePath), stat(filePath)]);
      return {
        name,
        paragraphs: chunkDocument(text).length,
        sizeBytes: info.size,
        uploadedAt: info.mtime.toISOString(),
      };
    }),
  );
  res.json({ documents });
});

// Example questions for the Ask screen, written by the LLM from the
// documents themselves (newest documents first).
app.get("/suggestions", async (req, res) => {
  res.json({ questions: await getSuggestions(3) });
});

// Upload a .txt, .md, .pdf or .docx file and index it (the app shows this to admins only).
// Uploading a file with the same name replaces the old one.
app.post("/documents", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Please choose a file to upload." });
  }
  const name = safeFileName(req.file.originalname);
  if (!isAllowedFile(name)) {
    return res
      .status(400)
      .json({ error: `Only ${ALLOWED_EXTENSIONS.join(", ")} files are supported.` });
  }
  console.log(`Upload: ${name} (${req.file.size} bytes)`);

  const filePath = documentPath(name);
  await writeFile(filePath, req.file.buffer);
  try {
    const { stored } = await indexDocument(filePath);
    if (stored === 0) {
      await unlink(filePath);
      resetBM25Index();
      return res.status(400).json({
        error: "No text found in that file. Scanned PDFs (pictures of pages) aren't supported.",
      });
    }
    resetBM25Index();
    generateSuggestions(name); // runs in the background
    res.status(201).json({ document: { name, paragraphs: stored } });
  } catch (error) {
    // Don't leave a file on disk that BM25 would search but Qdrant doesn't have.
    await unlink(filePath).catch(() => {});
    resetBM25Index();
    throw error;
  }
});

// Remove a document from disk and from Qdrant (the app shows this to admins only).
app.delete("/documents/:name", async (req, res) => {
  const name = safeFileName(req.params.name);
  if (!(await listDocumentNames()).includes(name)) {
    return res.status(404).json({ error: "Document not found." });
  }
  const filePath = documentPath(name);
  await deleteDocumentPoints(filePath);
  await unlink(filePath);
  resetBM25Index();
  await removeSuggestions(name);
  res.json({ deleted: name });
});

// Turn any error into a JSON message the app can show.
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `Files can be at most ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`
        : error.message;
    return res.status(400).json({ error: message });
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong on the server. Please try again." });
});

app.listen(PORT, () => {
  console.log(`RAG API running on http://localhost:${PORT} (provider: ${LLM_PROVIDER})`);
  generateMissingSuggestions(); // runs in the background
});

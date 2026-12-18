import Constants from "expo-constants";
import type { DocumentPickerAsset } from "expo-document-picker";

const SERVER_PORT = 3000;

// Where the RAG server runs. In development, Expo knows your computer's
// Wi-Fi address (e.g. "192.168.1.39:8081"), so we reuse that host.
// Set EXPO_PUBLIC_API_URL in mobile/.env to override it.
function getApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:${SERVER_PORT}`;
}

export const API_URL = getApiUrl();

export type Source = { file: string; paragraph: number; text: string };
export type Answer = { answer: string; sources: Source[] };
export type DocumentInfo = {
  name: string;
  paragraphs: number;
  sizeBytes: number;
  uploadedAt: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new Error(
      `Can't reach the server at ${API_URL}. Make sure it is running (npm run server) and your phone is on the same Wi-Fi as your computer.`,
    );
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status}).`);
  }
  return body as T;
}

export function askQuestion(question: string) {
  return request<Answer>("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
}

export async function getSuggestions() {
  const { questions } = await request<{ questions: string[] }>("/suggestions");
  return questions;
}

export async function listDocuments() {
  const { documents } = await request<{ documents: DocumentInfo[] }>("/documents");
  return documents;
}

export function uploadDocument(asset: DocumentPickerAsset) {
  const form = new FormData();
  if (asset.file) {
    // Web gives us a real File object.
    form.append("file", asset.file, asset.name);
  } else {
    // iOS / Android: React Native uploads the file from its uri.
    form.append("file", {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? "application/octet-stream",
    } as unknown as Blob);
  }
  return request<{ document: { name: string; paragraphs: number } }>("/documents", {
    method: "POST",
    body: form,
  });
}

export function deleteDocument(name: string) {
  return request<{ deleted: string }>(`/documents/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });
}

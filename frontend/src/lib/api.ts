import type { MemoryRecord, ProviderOption, TaskRecord } from "../types";

export const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export async function createTask(payload: {
  instruction: string;
  model: { provider: string; model: string; use_vision: "auto" | boolean };
  browser: { headless: boolean; session_id?: string; record_video: boolean };
}): Promise<TaskRecord> {
  const response = await fetch(`${API_BASE}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function listTasks(): Promise<TaskRecord[]> {
  const response = await fetch(`${API_BASE}/api/tasks`);
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function controlTask(taskId: string, action: "pause" | "resume" | "stop"): Promise<void> {
  const response = await fetch(`${API_BASE}/api/tasks/${taskId}/${action}`, { method: "POST" });
  if (!response.ok) throw new Error(await response.text());
}

export async function listModels(): Promise<ProviderOption[]> {
  const response = await fetch(`${API_BASE}/api/settings/models`);
  if (!response.ok) throw new Error(await response.text());
  const data = await response.json();
  return data.providers;
}

export async function searchMemory(query = ""): Promise<MemoryRecord[]> {
  const response = await fetch(`${API_BASE}/api/memory?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export function screenshotUrl(taskId: string): string {
  return `${API_BASE}/api/tasks/${taskId}/screenshots/latest?ts=${Date.now()}`;
}


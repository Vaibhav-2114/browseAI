import type {
  CredentialPublic,
  MemoryRecord,
  ProviderOption,
  SessionsResponse,
  TaskEvent,
  TaskRecord,
} from "../types";

export const API_BASE = import.meta.env.VITE_API_BASE ?? "";

// ─── Tasks ──────────────────────────────────────────────────────────

export async function createTask(payload: {
  instruction: string;
  model: { provider: string; model: string; use_vision: "auto" | boolean };
  browser: { headless: boolean; session_id?: string; record_video: boolean };
}): Promise<TaskRecord> {
  const res = await fetch(`${API_BASE}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listTasks(): Promise<TaskRecord[]> {
  const res = await fetch(`${API_BASE}/api/tasks`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getTask(taskId: string): Promise<TaskRecord> {
  const res = await fetch(`${API_BASE}/api/tasks/${taskId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function controlTask(taskId: string, action: "pause" | "resume" | "stop"): Promise<void> {
  const res = await fetch(`${API_BASE}/api/tasks/${taskId}/${action}`, { method: "POST" });
  if (!res.ok) throw new Error(await res.text());
}

export async function confirmTask(taskId: string, approved: boolean, note: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/tasks/${taskId}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ approved, note }),
  });
  if (!res.ok) throw new Error(await res.text());
}

// ─── Event streaming ────────────────────────────────────────────────

export function subscribeEvents(taskId: string, onEvent: (e: TaskEvent) => void): () => void {
  const stream = new EventSource(`${API_BASE}/api/tasks/${taskId}/events`);
  stream.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(msg.data) as TaskEvent;
      onEvent(parsed);
    } catch { /* skip malformed */ }
  };
  stream.onerror = () => { /* reconnect is handled by EventSource */ };
  return () => stream.close();
}

export async function downloadEvents(taskId: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/tasks/${taskId}/events.json`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

// ─── Screenshots ────────────────────────────────────────────────────

export function screenshotUrl(taskId: string): string {
  return `${API_BASE}/api/tasks/${taskId}/screenshots/latest?ts=${Date.now()}`;
}

// ─── File upload ────────────────────────────────────────────────────

export async function uploadFile(taskId: string, file: File): Promise<{ path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/tasks/${taskId}/files`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ─── Credentials Vault ──────────────────────────────────────────────

export async function listCredentials(): Promise<CredentialPublic[]> {
  const res = await fetch(`${API_BASE}/api/vault/credentials`);
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.map((c: Record<string, unknown>) => ({
    id: c.id,
    name: c.name,
    domain: c.domain,
    username: c.username ?? null,
    has_password: c.has_password ?? false,
    has_totp: c.has_totp ?? false,
    created_at: c.created_at ?? null,
  }));
}

export async function addCredential(payload: {
  name: string;
  domain: string;
  username: string;
  password: string;
  totp_secret?: string;
  notes?: string;
}): Promise<CredentialPublic> {
  const res = await fetch(`${API_BASE}/api/vault/credentials`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function deleteCredential(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/vault/credentials/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await res.text());
}

// ─── Sessions / Browser Profiles ────────────────────────────────────

export async function listSessions(): Promise<SessionsResponse> {
  const res = await fetch(`${API_BASE}/api/sessions`);
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  // Map backend format { session_id, path } → { id, name, path }
  const localProfiles = (data.local_profiles ?? []).map((p: Record<string, string>) => ({
    id: p.session_id ?? p.id,
    name: p.session_id ?? p.name ?? "Unknown",
    path: p.path,
  }));
  const systemProfiles = (data.system_chrome_profiles ?? []).map((p: Record<string, string>, i: number) => ({
    id: p.id ?? `chrome_${i}`,
    name: p.name ?? p.id ?? `Profile ${i}`,
    path: p.path ?? "",
  }));
  return { local_profiles: localProfiles, system_chrome_profiles: systemProfiles };
}

// ─── Memory ─────────────────────────────────────────────────────────

export async function searchMemory(query = ""): Promise<MemoryRecord[]> {
  const res = await fetch(`${API_BASE}/api/memory?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ─── Settings / Models ──────────────────────────────────────────────

export async function listModels(): Promise<{ providers: ProviderOption[] }> {
  const res = await fetch(`${API_BASE}/api/settings/models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

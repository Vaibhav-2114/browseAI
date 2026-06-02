// Core types for browseAI dashboard, matching backend API schemas.

export type TaskStatus =
  | "queued"
  | "planning"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "stopped"
  | "awaiting_confirmation";

export type EventType =
  | "task_created"
  | "plan"
  | "observation"
  | "action"
  | "browser"
  | "memory"
  | "recovery"
  | "screenshot"
  | "reasoning"
  | "status"
  | "error"
  | "result";

export interface TaskRecord {
  id: string;
  instruction: string;
  status: TaskStatus;
  provider: string;
  model: string;
  created_at: string;
  updated_at: string;
  result?: string | null;
  error?: string | null;
  metadata: Record<string, unknown>;
}

export interface TaskEvent {
  id?: number | null;
  task_id: string;
  type: EventType | string;
  message: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface ProviderOption {
  id: string;
  label: string;
  models: string[];
}

export interface MemoryRecord {
  id: string;
  kind: string;
  content: string;
  metadata: Record<string, unknown>;
  score?: number | null;
  created_at?: string | null;
}

export interface CredentialPublic {
  id: string;
  name: string;
  domain: string;
  username: string | null;
  has_password: boolean;
  has_totp: boolean;
  created_at: string | null;
}

export interface BrowserProfile {
  id: string;
  name: string;
  path?: string;
  last_used?: string | null;
}

export interface SessionsResponse {
  local_profiles: BrowserProfile[];
  system_chrome_profiles: BrowserProfile[];
}

export type View = "control" | "vault" | "sessions" | "memory";

export type TaskStatus =
  | "queued"
  | "planning"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "stopped"
  | "awaiting_confirmation";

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
  type: string;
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


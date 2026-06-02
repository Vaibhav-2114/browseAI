import type { TaskStatus, EventType } from "../types";

export const STATUS_PROGRESS: Record<TaskStatus, number> = {
  queued: 5,
  planning: 25,
  running: 65,
  paused: 50,
  awaiting_confirmation: 45,
  completed: 100,
  failed: 100,
  stopped: 100,
};

export const STATUS_LABEL: Record<TaskStatus, string> = {
  queued: "Queued",
  planning: "Planning",
  running: "Running",
  paused: "Paused",
  awaiting_confirmation: "Awaiting Confirmation",
  completed: "Completed",
  failed: "Failed",
  stopped: "Stopped",
};

export const STATUS_COLOR: Record<TaskStatus, string> = {
  queued: "text-[var(--muted-foreground)]",
  planning: "text-[var(--teal)]",
  running: "text-[var(--teal)]",
  paused: "text-[var(--amber)]",
  awaiting_confirmation: "text-[var(--amber)]",
  completed: "text-[var(--success)]",
  failed: "text-[var(--rose-accent)]",
  stopped: "text-[var(--rose-accent)]",
};

export const EVENT_COLOR: Record<string, { text: string; dot: string; label: string }> = {
  task_created: { text: "text-[var(--teal)]", dot: "bg-[var(--teal)]", label: "CREATED" },
  plan: { text: "text-[var(--teal)]", dot: "bg-[var(--teal)]", label: "PLAN" },
  observation: { text: "text-[oklch(0.8_0.12_220)]", dot: "bg-[oklch(0.8_0.12_220)]", label: "OBSERVE" },
  action: { text: "text-[var(--amber)]", dot: "bg-[var(--amber)]", label: "ACTION" },
  browser: { text: "text-[oklch(0.78_0.13_280)]", dot: "bg-[oklch(0.78_0.13_280)]", label: "BROWSER" },
  memory: { text: "text-[oklch(0.78_0.14_320)]", dot: "bg-[oklch(0.78_0.14_320)]", label: "MEMORY" },
  recovery: { text: "text-[var(--amber)]", dot: "bg-[var(--amber)]", label: "RECOVER" },
  screenshot: { text: "text-[oklch(0.8_0.1_180)]", dot: "bg-[oklch(0.8_0.1_180)]", label: "SHOT" },
  reasoning: { text: "text-[oklch(0.78_0.08_270)]", dot: "bg-[oklch(0.78_0.08_270)]", label: "THINK" },
  status: { text: "text-[var(--muted-foreground)]", dot: "bg-[var(--muted-foreground)]", label: "STATUS" },
  error: { text: "text-[var(--rose-accent)]", dot: "bg-[var(--rose-accent)]", label: "ERROR" },
  result: { text: "text-[var(--success)]", dot: "bg-[var(--success)]", label: "RESULT" },
};

export function eventColor(type: string) {
  return EVENT_COLOR[type] ?? EVENT_COLOR.status;
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function formatElapsed(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m.toString().padStart(2, "0")}:${r.toString().padStart(2, "0")}`;
}

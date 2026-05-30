import type { TaskStatus } from "../types";

const colors: Record<TaskStatus, string> = {
  queued: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  planning: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  running: "border-signal/40 bg-signal/10 text-signal",
  paused: "border-sky-300/40 bg-sky-300/10 text-sky-200",
  completed: "border-emerald-300/40 bg-emerald-300/10 text-emerald-200",
  failed: "border-rose-300/40 bg-rose-300/10 text-rose-200",
  stopped: "border-zinc-400/40 bg-zinc-400/10 text-zinc-300",
  awaiting_confirmation: "border-amber-300/40 bg-amber-300/10 text-amber-200"
};

export default function StatusPill({ status, compact }: { status: TaskStatus; compact?: boolean }) {
  return (
    <span
      className={`inline-flex h-7 items-center rounded-lg border px-2 text-xs font-medium capitalize ${colors[status]} ${
        compact ? "h-6 max-w-[96px] truncate px-1.5" : ""
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}


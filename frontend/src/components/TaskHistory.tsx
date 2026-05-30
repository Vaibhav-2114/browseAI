import { Clock3 } from "lucide-react";
import type { TaskRecord } from "../types";
import StatusPill from "./StatusPill";

interface Props {
  tasks: TaskRecord[];
  activeTaskId?: string;
  onSelect: (task: TaskRecord) => void;
}

export default function TaskHistory({ tasks, activeTaskId, onSelect }: Props) {
  return (
    <section className="min-h-0 flex-1 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Clock3 className="h-4 w-4 text-rosewire" />
        <span>History</span>
      </div>
      <div className="scrollbar-thin max-h-[360px] space-y-2 overflow-y-auto pr-1">
        {tasks.map((task) => (
          <button
            key={task.id}
            onClick={() => onSelect(task)}
            className={`history-row ${activeTaskId === task.id ? "active" : ""}`}
          >
            <span className="line-clamp-2 text-left text-sm">{task.instruction}</span>
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-zinc-500">{new Date(task.created_at).toLocaleTimeString()}</span>
              <StatusPill status={task.status} compact />
            </span>
            {task.error ? (
              <p className="mt-2 text-[11px] text-rose-200/80 line-clamp-2">Error: {task.error}</p>
            ) : task.result ? (
              <p className="mt-2 text-[11px] text-emerald-200/80 line-clamp-2">Result: {task.result}</p>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}


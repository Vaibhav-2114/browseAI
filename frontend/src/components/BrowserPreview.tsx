import { RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { screenshotUrl } from "../lib/api";
import type { TaskEvent, TaskRecord } from "../types";

interface Props {
  task: TaskRecord | null;
  events: TaskEvent[];
}

export default function BrowserPreview({ task, events }: Props) {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!task) {
      setImage(null);
      return;
    }
    const hasScreenshot = events.some((event) => event.type.includes("screenshot"));
    if (hasScreenshot || ["completed", "failed"].includes(task.status)) {
      setImage(screenshotUrl(task.id));
    }
  }, [task?.id, task?.status, events.length]);

  const lastEvent = useMemo(() => events[events.length - 1], [events]);

  return (
    <div className="flex h-[calc(100%-32px)] min-h-[460px] flex-col overflow-hidden rounded-3xl border border-line bg-black/45 shadow-glow">
      <div className="flex flex-col gap-3 border-b border-line bg-zinc-950/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">Browser frame</p>
          <p className="truncate text-sm text-zinc-200">{task?.instruction ?? "No task selected"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => task && setImage(screenshotUrl(task.id))} className="icon-button" title="Refresh screenshot">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid flex-1 overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(94,234,212,0.06),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(251,113,133,0.06),transparent_30%)]">
        {image ? (
          <img
            src={image}
            alt="Browser screenshot"
            onError={() => setImage(null)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center text-sm text-zinc-400">
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white/5 text-xl text-zinc-500">⛶</div>
            <div className="max-w-[420px] text-base leading-6 text-zinc-300">
              {task ? "No screenshot yet — continue the task to capture browser output." : "Select or run a task to preview browser output."}
            </div>
            {lastEvent ? (
              <div className="rounded-2xl border border-line bg-black/50 px-4 py-3 text-left text-xs text-zinc-400">
                <div className="font-medium text-zinc-100">Latest event</div>
                <div className="mt-2 text-zinc-300">{lastEvent.message}</div>
              </div>
            ) : null}
            {task?.error ? (
              <div className="rounded-2xl border border-rose-400/30 bg-rose-400/5 px-3 py-2 text-xs text-rose-200">Error: {task.error}</div>
            ) : null}
            {task?.result ? (
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-200">Result available</div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}


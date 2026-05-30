import { useEffect, useRef } from "react";
import type { TaskEvent } from "../types";

interface Props {
  events: TaskEvent[];
}

export default function LiveLogs({ events }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight, behavior: "smooth" });
  }, [events.length]);

  return (
    <div ref={containerRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto rounded-lg border border-line bg-black/40 p-3 font-mono text-xs leading-5">
      {events.length === 0 ? (
        <div className="text-zinc-500">Waiting for events</div>
      ) : (
        events.map((event, index) => {
          const payload = event.payload && Object.keys(event.payload).length
            ? JSON.stringify(event.payload, null, 2)
            : null;

          return (
            <div key={`${event.id ?? index}-${event.created_at}`} className="log-line">
              <span className="text-zinc-500">{new Date(event.created_at).toLocaleTimeString()}</span>
              <span className="text-signal">{event.type}</span>
              <span className="text-zinc-300">{event.message}</span>
              {payload ? (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-black/70 p-2 text-[0.7rem] text-zinc-400">
                  {payload}
                </pre>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}


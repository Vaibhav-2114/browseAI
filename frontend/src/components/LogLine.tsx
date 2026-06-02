import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Code } from "lucide-react";
import { eventColor, formatTime } from "../lib/constants";
import type { TaskEvent } from "../types";

export function LogLine({ event }: { event: TaskEvent }) {
  const [open, setOpen] = useState(false);
  const c = eventColor(event.type);
  const hasPayload = event.payload && Object.keys(event.payload).length > 0;

  return (
    <div className="group rounded-md px-2 py-1 transition hover:bg-white/[0.03]">
      <button
        onClick={() => hasPayload && setOpen((v) => !v)}
        className="flex w-full items-start gap-3 text-left"
      >
        <span className="font-mono text-[10px] leading-5 text-muted-foreground/70 tabular-nums">
          {formatTime(event.created_at)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${c.dot}`} />
          <span className={`font-mono text-[10px] font-semibold leading-5 ${c.text}`}>
            {c.label.padEnd(7, "\u00a0")}
          </span>
        </span>
        <span className="min-w-0 flex-1 break-words font-mono text-xs leading-5 text-foreground/90">
          {event.message}
        </span>
        {hasPayload && (
          <ChevronRight
            className={`mt-1 h-3 w-3 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
          />
        )}
      </button>
      <AnimatePresence>
        {open && hasPayload && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <pre className="ml-[3.6rem] mt-1 max-h-72 overflow-auto rounded-md border border-border/60 bg-background/80 p-3 font-mono text-[11px] text-foreground/80 scrollbar-thin">
              <div className="mb-1 flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-muted-foreground">
                <Code className="h-3 w-3" /> payload
              </div>
              {JSON.stringify(event.payload, null, 2)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

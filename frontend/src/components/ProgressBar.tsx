import { motion } from "framer-motion";
import { STATUS_LABEL, STATUS_PROGRESS } from "../lib/constants";
import type { TaskStatus } from "../types";

export function ProgressBar({ status }: { status: TaskStatus }) {
  const pct = STATUS_PROGRESS[status];
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Task Progress
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-foreground">{STATUS_LABEL[status]}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-teal">{pct}%</span>
        </div>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-card/80 ring-1 ring-inset ring-border/60">
        <motion.div
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 80, damping: 18 }}
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-progress"
          style={{ boxShadow: "0 0 16px var(--teal-glow)" }}
        />
        <div className="shimmer absolute inset-0 opacity-50" />
      </div>
    </div>
  );
}

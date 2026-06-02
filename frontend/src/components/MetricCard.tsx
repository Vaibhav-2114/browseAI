import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface Props {
  title: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  accent?: "teal" | "amber" | "rose";
  delay?: number;
}

const accents = {
  teal: "from-teal/20 to-transparent text-teal",
  amber: "from-amber/20 to-transparent text-amber",
  rose: "from-rose/20 to-transparent text-rose",
};

export function MetricCard({ title, value, hint, icon, accent = "teal", delay = 0 }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl"
    >
      <div className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${accents[accent]} blur-2xl opacity-60`} />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {title}
          </div>
          <div className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </div>
          {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
        </div>
        <div className={`grid h-9 w-9 place-items-center rounded-xl border border-border/60 bg-background/60 ${accents[accent].split(" ").pop()}`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

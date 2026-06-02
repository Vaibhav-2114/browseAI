import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Brain, Search, Sparkles, Tag, Calendar } from "lucide-react";
import { searchMemory } from "../lib/api";
import type { MemoryRecord } from "../types";

export function MemoryExplorer() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MemoryRecord[]>([]);

  useEffect(() => {
    const id = setTimeout(() => {
      searchMemory(q)
        .then(setItems)
        .catch((err) => console.error("Failed to search memories:", err));
    }, 150);
    return () => clearTimeout(id);
  }, [q]);

  const counts = useMemo(() => ({
    sqlite: items.length,
    vector: items.filter((i) => i.score != null).length,
  }), [items]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Recall</div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Memory explorer</h1>
          <p className="mt-1 text-sm text-muted-foreground">SQLite events + vector embeddings. Agents reuse this on every task.</p>
        </div>
        <div className="flex gap-2">
          <Stat label="SQLite" value={counts.sqlite} />
          <Stat label="Vector" value={counts.vector} accent />
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 p-1.5 backdrop-blur-xl">
        <Search className="ml-2 h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search memories by content, domain, kind…"
          className="flex-1 bg-transparent px-1 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
        />
        {q && (
          <button onClick={() => setQ("")} className="mr-2 rounded-md border border-border/60 px-2 py-1 text-[10px] text-muted-foreground hover:text-foreground">clear</button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((m, i) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl transition hover:border-teal/40"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br from-teal/15 to-rose/10 blur-2xl opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="relative flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-background/80 ring-1 ring-border/60">
                <Brain className="h-4.5 w-4.5 text-teal" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-teal/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal">
                    <Tag className="mr-0.5 inline h-2.5 w-2.5" /> {m.kind}
                  </span>
                  {m.score != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber">
                      <Sparkles className="h-2.5 w-2.5" /> {(m.score * 100).toFixed(0)}%
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-muted-foreground">{m.id}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-foreground/90">{m.content}</p>
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 font-mono text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    {Object.entries(m.metadata).slice(0, 2).map(([k, v]) => (
                      <span key={k} className="rounded bg-background/60 px-1.5 py-0.5">{k}: <span className="text-foreground">{String(v)}</span></span>
                    ))}
                  </span>
                  {m.created_at && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-2.5 w-2.5" /> {new Date(m.created_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full grid place-items-center rounded-2xl border border-dashed border-border/60 py-16 text-sm text-muted-foreground">
            No memories match "{q}".
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2 backdrop-blur-xl ${accent ? "border-teal/40 bg-teal/5 glow-teal" : "border-border/60 bg-card/60"}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-display text-lg font-semibold">{value}</div>
    </div>
  );
}

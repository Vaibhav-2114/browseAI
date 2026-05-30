import { Database, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { searchMemory } from "../lib/api";
import type { MemoryRecord } from "../types";

export default function MemoryPanel() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MemoryRecord[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      searchMemory(query).then(setItems).catch(() => setItems([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <section className="panel min-h-[240px]">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-200">
        <Database className="h-4 w-4 text-emerald-300" />
        <span>Memory</span>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} className="field w-full pl-9" />
      </div>
      <div className="scrollbar-thin mt-3 max-h-40 space-y-2 overflow-y-auto">
        {items.length === 0 ? (
          <div className="rounded-lg border border-line bg-black/25 p-4 text-sm text-zinc-500">
            No memory records found.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-lg border border-line bg-black/25 p-2">
              <div className="mb-1 text-xs uppercase text-zinc-500">{item.kind}</div>
              <div className="line-clamp-3 text-xs leading-5 text-zinc-300">{item.content}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}


import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Command, Search } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { ControlCenter } from "./ControlCenter";
import { CredentialsVault } from "./CredentialsVault";
import { BrowserProfiles } from "./BrowserProfiles";
import { MemoryExplorer } from "./MemoryExplorer";
import type { View } from "../types";

const TITLES: Record<View, string> = {
  control: "Control Center",
  vault: "Credentials Vault",
  sessions: "Browser Profiles",
  memory: "Memory Explorer",
};

export function Dashboard() {
  const [view, setView] = useState<View>("control");
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar active={view} onChange={setView} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-border/60 bg-background/70 px-6 py-3 backdrop-blur-xl">
          <div className="text-sm">
            <span className="text-muted-foreground">browseAI</span>
            <span className="mx-2 text-muted-foreground/50">/</span>
            <span className="font-medium text-foreground">{TITLES[view]}</span>
          </div>
          <div className="ml-auto hidden items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5 text-xs text-muted-foreground md:flex">
            <Search className="h-3.5 w-3.5" />
            <span>Search tasks, memories…</span>
            <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-border/60 bg-background/80 px-1.5 py-0.5 font-mono text-[10px]">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </div>
          <button className="relative grid h-9 w-9 place-items-center rounded-lg border border-border/60 bg-card/60 text-muted-foreground transition hover:text-foreground hover:border-teal/40">
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber" />
          </button>
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-accent font-display text-sm font-semibold text-background glow-teal">
            AI
          </div>
        </header>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {view === "control"  && <ControlCenter />}
              {view === "vault"    && <CredentialsVault />}
              {view === "sessions" && <BrowserProfiles />}
              {view === "memory"   && <MemoryExplorer />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

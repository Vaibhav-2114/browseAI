import { motion } from "framer-motion";
import { Activity, Bot, KeyRound, Layers, Brain, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import type { View } from "../types";

const NAV: { id: View; label: string; icon: typeof Activity; hint: string }[] = [
  { id: "control", label: "Control Center", icon: Activity, hint: "Active runs" },
  { id: "vault", label: "Credentials Vault", icon: KeyRound, hint: "Secrets" },
  { id: "sessions", label: "Browser Profiles", icon: Layers, hint: "Sessions" },
  { id: "memory", label: "Memory Explorer", icon: Brain, hint: "Recall" },
];

interface Props {
  active: View;
  onChange: (v: View) => void;
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ active, onChange, collapsed, onToggle }: Props) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 264 }}
      transition={{ type: "spring", stiffness: 220, damping: 28 }}
      className="relative z-20 flex h-screen flex-col border-r border-border/60 glass-strong"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-accent glow-teal">
          <Bot className="h-5 w-5 text-background" strokeWidth={2.5} />
          <span className="absolute -inset-0.5 rounded-xl ring-1 ring-inset ring-white/20" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="font-display text-lg font-semibold leading-tight tracking-tight">
              browse<span className="text-gradient">AI</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Agent Control
            </div>
          </div>
        )}
        <button
          onClick={onToggle}
          className="ml-auto grid h-7 w-7 place-items-center rounded-md border border-border/60 bg-card/60 text-muted-foreground transition hover:text-foreground hover:border-teal/50"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Status */}
      <div className={`mx-3 mb-4 flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 ${collapsed ? "justify-center" : ""}`}>
        <span className="relative grid h-2 w-2 place-items-center">
          <span className="absolute inset-0 rounded-full bg-success pulse-dot" />
          <span className="h-2 w-2 rounded-full bg-success" />
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-foreground">Connected</div>
            <div className="truncate font-mono text-[10px] text-muted-foreground">browser-use@v0.6.1</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ id, label, icon: Icon, hint }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all ${
                isActive
                  ? "bg-gradient-to-r from-teal/15 to-rose/10 text-foreground"
                  : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-y-1.5 left-0 w-0.5 rounded-r bg-gradient-accent glow-teal"
                />
              )}
              <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-teal" : ""}`} />
              {!collapsed && (
                <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{label}</span>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">{hint}</span>
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="m-3 rounded-xl border border-border/60 bg-gradient-to-br from-teal/10 via-transparent to-rose/10 p-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5 text-amber" />
            <span>Pro tier</span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            Unlimited concurrent agents & vector memory.
          </div>
        </div>
      )}
    </motion.aside>
  );
}

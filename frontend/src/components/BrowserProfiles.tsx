import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Chrome, Folder, HardDrive, Layers, Check } from "lucide-react";
import { listSessions } from "../lib/api";
import type { BrowserProfile, SessionsResponse } from "../types";

export function BrowserProfiles() {
  const [data, setData] = useState<SessionsResponse | null>(null);
  const [selected, setSelected] = useState<string>(
    () => localStorage.getItem("selected_session_id") || "local_default"
  );

  useEffect(() => {
    listSessions()
      .then(setData)
      .catch((err) => console.error("Failed to load sessions:", err));
  }, []);

  const handleSelect = (id: string) => {
    setSelected(id);
    localStorage.setItem("selected_session_id", id);
  };

  if (!data) return <div className="p-10 text-muted-foreground">Loading sessions…</div>;

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Browser environments</div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Profiles & sessions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a profile to inject into <span className="font-mono text-foreground">BrowserOptions.session_id</span> when creating a task.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Local agent profiles" icon={<HardDrive className="h-4 w-4 text-teal" />} hint="Sandboxed agent identities">
          {data.local_profiles.map((p, i) => (
            <ProfileRow key={p.id} profile={p} icon={<Layers className="h-4 w-4 text-teal" />} active={selected === p.id} onSelect={() => handleSelect(p.id)} delay={i * 0.04} />
          ))}
          {data.local_profiles.length === 0 && (
            <div className="p-4 text-center text-xs text-muted-foreground">No local profiles found.</div>
          )}
        </Section>
        <Section title="System Chrome profiles" icon={<Chrome className="h-4 w-4 text-amber" />} hint="Reuses your real Chrome session">
          {data.system_chrome_profiles.map((p, i) => (
            <ProfileRow key={p.id} profile={p} icon={<Chrome className="h-4 w-4 text-amber" />} active={selected === p.id} onSelect={() => handleSelect(p.id)} delay={i * 0.04} />
          ))}
          {data.system_chrome_profiles.length === 0 && (
            <div className="p-4 text-center text-xs text-muted-foreground">No system Chrome profiles found.</div>
          )}
        </Section>
      </div>

      <div className="rounded-2xl border border-teal/30 bg-card/60 p-4 backdrop-blur-xl glow-teal">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Will be sent on task create</div>
            <div className="mt-1 font-mono text-sm text-foreground">
              session_id: <span className="text-teal">"{selected}"</span>
            </div>
          </div>
          <code className="rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-mono text-xs text-muted-foreground">POST /api/tasks</code>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon, hint, children }: { title: string; icon: React.ReactNode; hint: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">{icon}{title}</div>
        <div className="text-[10px] text-muted-foreground">{hint}</div>
      </div>
      <div className="space-y-2 p-3">{children}</div>
    </div>
  );
}

function ProfileRow({ profile, icon, active, onSelect, delay }: { profile: BrowserProfile; icon: React.ReactNode; active: boolean; onSelect: () => void; delay: number }) {
  return (
    <motion.button
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
        active
          ? "border-teal/60 bg-teal/10 glow-teal"
          : "border-border/60 bg-background/40 hover:border-teal/40 hover:bg-card/70"
      }`}
    >
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-card/80 ring-1 ring-border/60">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground">{profile.name}</div>
        <div className="flex items-center gap-1 truncate font-mono text-[10px] text-muted-foreground">
          <Folder className="h-3 w-3" /> {profile.path}
        </div>
      </div>
      <div className={`grid h-6 w-6 place-items-center rounded-full border ${active ? "border-teal bg-teal text-background" : "border-border/60"}`}>
        {active && <Check className="h-3.5 w-3.5" />}
      </div>
    </motion.button>
  );
}

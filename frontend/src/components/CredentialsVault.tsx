import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, KeyRound, Plus, ShieldCheck, Smartphone, Trash2, User, X } from "lucide-react";
import { listCredentials, addCredential, deleteCredential } from "../lib/api";
import type { CredentialPublic } from "../types";

export function CredentialsVault() {
  const [items, setItems] = useState<CredentialPublic[]>([]);
  const [open, setOpen] = useState(false);

  const refresh = () => listCredentials().then(setItems).catch(() => setItems([]));
  useEffect(() => { refresh(); }, []);

  const onDelete = async (id: string) => {
    await deleteCredential(id);
    refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Secrets</div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Credentials Vault</h1>
          <p className="mt-1 text-sm text-muted-foreground">Encrypted at rest. Agents request access per-task.</p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-accent px-4 py-2.5 text-sm font-semibold text-background shadow-lg shadow-teal/30 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" /> Add credential
        </button>
      </div>

      {items.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-border/60 py-16 text-sm text-muted-foreground">
          No credentials stored yet. Click "Add credential" to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl transition hover:border-teal/40"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-teal/10 blur-2xl opacity-0 transition-opacity group-hover:opacity-100" />
              <div className="relative flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-background/80 ring-1 ring-border/60">
                  <KeyRound className="h-5 w-5 text-teal" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-base font-semibold text-foreground">{c.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                    <Globe className="h-3 w-3" /> {c.domain}
                  </div>
                </div>
                <button
                  onClick={() => onDelete(c.id)}
                  className="grid h-8 w-8 place-items-center rounded-md border border-border/60 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-rose hover:border-rose/40"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5 text-xs">
                <Row icon={<User className="h-3.5 w-3.5" />} label="Username" value={c.username ?? "—"} />
                <Row icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Password" value={c.has_password ? "Stored" : "—"} good={c.has_password} />
                <Row icon={<Smartphone className="h-3.5 w-3.5" />} label="TOTP" value={c.has_totp ? "Stored" : "—"} good={c.has_totp} />
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 font-mono text-[10px] text-muted-foreground">
                <span>{c.created_at ? new Date(c.created_at).toLocaleDateString() : "—"}</span>
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-success">encrypted</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AddCredentialDrawer open={open} onClose={() => setOpen(false)} onCreated={refresh} />
    </div>
  );
}

function Row({ icon, label, value, good }: { icon: React.ReactNode; label: string; value: string; good?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-background/40 px-2.5 py-1.5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <span className={`font-mono ${good ? "text-success" : "text-foreground"}`}>{value}</span>
    </div>
  );
}

function AddCredentialDrawer({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: "", domain: "", username: "", password: "", totp_secret: "", notes: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await addCredential(form);
      onCreated();
      setForm({ name: "", domain: "", username: "", password: "", totp_secret: "", notes: "" });
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm" />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 220, damping: 28 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md glass-strong border-l border-border/60"
          >
            <form onSubmit={submit} className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">New entry</div>
                  <div className="font-display text-lg font-semibold">Add credential</div>
                </div>
                <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-md border border-border/60 text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-5">
                <Field label="Name" value={form.name} onChange={(v) => setForm(f => ({ ...f, name: v }))} placeholder="Acme Portal" required />
                <Field label="Domain" value={form.domain} onChange={(v) => setForm(f => ({ ...f, domain: v }))} placeholder="acme-portal.com" required />
                <Field label="Username" value={form.username} onChange={(v) => setForm(f => ({ ...f, username: v }))} placeholder="user@example.com" />
                <Field label="Password" type="password" value={form.password} onChange={(v) => setForm(f => ({ ...f, password: v }))} required />
                <Field label="TOTP secret" value={form.totp_secret} onChange={(v) => setForm(f => ({ ...f, totp_secret: v }))} placeholder="Base32 secret (optional)" mono />
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notes</div>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
                    rows={3}
                    className="w-full resize-none rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-sm focus:border-teal/50 focus:outline-none focus:ring-1 focus:ring-teal/40"
                  />
                </div>
              </div>
              <div className="border-t border-border/60 p-5">
                <button disabled={busy} className="w-full rounded-xl bg-gradient-accent px-4 py-2.5 text-sm font-semibold text-background shadow-lg shadow-teal/30 transition hover:brightness-110 disabled:opacity-60">
                  {busy ? "Saving…" : "Save credential"}
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", required, mono }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean; mono?: boolean }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}{required && <span className="text-rose"> *</span>}</div>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={`w-full rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-sm placeholder:text-muted-foreground/70 focus:border-teal/50 focus:outline-none focus:ring-1 focus:ring-teal/40 ${mono ? "font-mono" : ""}`}
      />
    </div>
  );
}

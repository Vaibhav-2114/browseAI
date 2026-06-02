import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ShieldAlert, X } from "lucide-react";

interface Props {
  visible: boolean;
  question?: string;
  onDecision: (approved: boolean, note: string) => Promise<void> | void;
}

export function ConfirmationPanel({ visible, question, onDecision }: Props) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (approved: boolean) => {
    setBusy(true);
    try {
      await onDecision(approved, note);
      setNote("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          className="relative overflow-hidden rounded-2xl border border-amber/40 bg-card/80 p-5 backdrop-blur-xl glow-amber"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-rose/15 blur-3xl" />

          <div className="relative flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber/15 ring-1 ring-amber/50">
              <ShieldAlert className="h-5 w-5 text-amber" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber">
                  Human in the loop
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">awaiting_confirmation</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground">
                Agent needs your approval to continue
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {question ?? "The agent reached a destructive or sensitive step. Review the planned next action and approve, deny, or provide guidance."}
              </p>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Optional note: e.g. 'Use the May 2026 invoice only, skip drafts.'"
                className="mt-4 w-full resize-none rounded-xl border border-border/60 bg-background/60 px-3.5 py-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => send(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-success/90 to-teal/80 px-4 py-2 text-sm font-semibold text-background shadow-lg shadow-success/20 transition hover:brightness-110 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" /> Approve & continue
                </button>
                <button
                  onClick={() => send(false)}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose/50 bg-rose/10 px-4 py-2 text-sm font-semibold text-rose transition hover:bg-rose/20 disabled:opacity-60"
                >
                  <X className="h-4 w-4" /> Deny
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Clock3,
  Eye,
  Globe,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Terminal,
  Upload,
  Download,
  Cpu,
  ChevronDown,
  SkipBack,
  SkipForward,
  Settings,
} from "lucide-react";
import {
  createTask,
  listTasks,
  controlTask,
  confirmTask,
  subscribeEvents,
  downloadEvents,
  screenshotUrl,
  uploadFile,
  listModels,
} from "../lib/api";
import { eventColor, formatElapsed, STATUS_LABEL } from "../lib/constants";
import type { ProviderOption, TaskEvent, TaskRecord, TaskStatus } from "../types";
import { MetricCard } from "./MetricCard";
import { ProgressBar } from "./ProgressBar";
import { ConfirmationPanel } from "./ConfirmationPanel";
import { LogLine } from "./LogLine";

const TEMPLATES = [
  { title: "Extract invoice", body: "Sign into the billing portal, find the latest invoice and extract line items into JSON." },
  { title: "Monitor inventory", body: "Open the supplier portal hourly and report when product XYZ comes back in stock." },
  { title: "Research competitor", body: "Compile pricing tiers from the top 5 competitor websites and summarize differences." },
  { title: "Form filler", body: "Fill out the supplier onboarding form using data from /uploads/supplier.csv." },
];

export function ControlCenter() {
  const [task, setTask] = useState<TaskRecord | null>(null);
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [provider, setProvider] = useState("anthropic");
  const [model, setModel] = useState("claude-sonnet-4.5");
  const [vision, setVision] = useState<"auto" | "on" | "off">("auto");
  const [headless, setHeadless] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [filter, setFilter] = useState("");
  const [fit, setFit] = useState<"fit" | "original">("fit");
  const [shotKey, setShotKey] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [drag, setDrag] = useState(false);
  const [hasScreenshot, setHasScreenshot] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [shotRefreshInterval, setShotRefreshInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  
  const logRef = useRef<HTMLDivElement>(null);

  // Load latest task + models
  useEffect(() => {
    listTasks()
      .then((tasks) => {
        if (tasks && tasks.length > 0) {
          const sorted = [...tasks].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
          setTask(sorted[0]);
        }
      })
      .catch((err) => console.error("Failed to load tasks:", err));

    listModels()
      .then((r) => {
        setProviders(r.providers);
        if (r.providers.length > 0) {
          const first = r.providers[0];
          setProvider(first.id);
          if (first.models.length > 0) {
            setModel(first.models[0]);
          }
        }
      })
      .catch((err) => console.error("Failed to load models:", err));
  }, []);

  // Fetch events for loaded task and subscribe to new events
  useEffect(() => {
    if (!task) {
      setEvents([]);
      return;
    }
    
    // Reset screenshot error state
    setHasScreenshot(true);

    // Fetch existing events
    downloadEvents(task.id)
      .then((blob) => blob.text())
      .then((text) => {
        try {
          const parsed = JSON.parse(text) as TaskEvent[];
          setEvents(parsed);
        } catch {
          setEvents([]);
        }
      })
      .catch(() => setEvents([]));

    // Subscribe to SSE
    const unsub = subscribeEvents(task.id, (e) => {
      setEvents((prev) => {
        // Prevent duplicate events
        if (e.id && prev.some((x) => x.id === e.id)) return prev;
        return [...prev, e];
      });
      if (e.type === "screenshot") {
        setShotKey((k) => k + 1);
        setHasScreenshot(true);
      }
      // If event dictates status change, update local state
      if (e.type === "status" && e.payload?.status) {
        setTask((t) => (t ? { ...t, status: e.payload.status as TaskStatus } : t));
      }
    });

    return unsub;
  }, [task?.id]);

  // Auto-refresh screenshot every 3 seconds when task is running
  useEffect(() => {
    if (shotRefreshInterval) {
      clearInterval(shotRefreshInterval);
      setShotRefreshInterval(null);
    }
    if (task && (task.status === "running" || task.status === "paused")) {
      const interval = setInterval(() => {
        setShotKey((k) => k + 1);
        setHasScreenshot(true);
      }, 3000);
      setShotRefreshInterval(interval);
      return () => clearInterval(interval);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id, task?.status]);

  // Auto-scroll log
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [events.length]);

  // Timer
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const counts = useMemo(() => {
    const total = events.length;
    const actions = events.filter((e) => e.type === "action").length;
    const observations = events.filter((e) => e.type === "observation").length;
    return { total, actions, observations };
  }, [events]);

  const elapsedMs = task ? now - new Date(task.created_at).getTime() : 0;

  const filtered = useMemo(() => {
    if (!filter.trim()) return events;
    const f = filter.toLowerCase();
    return events.filter(
      (e) =>
        e.message.toLowerCase().includes(f) ||
        e.type.toLowerCase().includes(f) ||
        JSON.stringify(e.payload).toLowerCase().includes(f)
    );
  }, [events, filter]);

  const updateStatus = async (next: () => Promise<void>, status: TaskStatus) => {
    try {
      await next();
      setTask((t) => (t ? { ...t, status } : t));
    } catch (err) {
      console.error(`Failed to update status to ${status}:`, err);
    }
  };

  const handleDownload = async () => {
    if (!task) return;
    try {
      const blob = await downloadEvents(task.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${task.id}-events.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download events:", err);
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files || !task) return;
    for (const f of Array.from(files)) {
      try {
        await uploadFile(task.id, f);
      } catch (err) {
        console.error("Failed to upload file:", err);
      }
    }
  };

  const handleLaunch = async () => {
    if (!instruction.trim()) return;
    setIsLaunching(true);
    try {
      const selectedSession = localStorage.getItem("selected_session_id") || "local_default";
      const payload = {
        instruction,
        model: {
          provider,
          model,
          use_vision: (vision === "auto" ? "auto" : vision === "on") as "auto" | boolean,
        },
        browser: {
          headless,
          session_id: selectedSession,
          record_video: true,
        },
      };
      const newTask = await createTask(payload);
      setTask(newTask);
      setEvents([]);
      setShotKey(0);
      setHasScreenshot(true);
    } catch (err) {
      console.error("Failed to launch task:", err);
      alert("Failed to launch task: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsLaunching(false);
    }
  };

  const hitlQuestion = useMemo(() => {
    const req = [...events].reverse().find((e) => e.type === "confirmation_required" || e.payload?.question);
    return (req?.payload?.question as string) || req?.message || "Operator action required. Proceed?";
  }, [events]);

  const currentProvider = providers.find((p) => p.id === provider);
  const models = currentProvider?.models ?? [];

  // Parse current page URL from log history dynamically
  const currentUrl = useMemo(() => {
    for (let i = events.length - 1; i >= 0; i--) {
      const payload = events[i].payload;
      if (payload && typeof payload.url === "string") {
        return payload.url;
      }
      if (events[i].message && events[i].message.includes("http")) {
        const match = events[i].message.match(/https?:\/\/[^\s]+/);
        if (match) return match[0];
      }
    }
    return "https://www.google.com";
  }, [events]);

  return (
    <div className="space-y-5">
      {/* Header / breadcrumb */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Live Execution
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Control Center
          </h1>
        </div>
        {task && (
          <div className="flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-teal pulse-dot" />
            task <span className="text-foreground">{task.id}</span>
            <span>·</span>
            <span className="text-foreground">{task.model}</span>
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Actions" value={counts.actions} hint="UI interactions performed" icon={<MousePointerClick className="h-4 w-4" />} accent="teal" delay={0} />
        <MetricCard title="Observations" value={counts.observations} hint="DOM snapshots understood" icon={<Eye className="h-4 w-4" />} accent="amber" delay={0.05} />
        <MetricCard title="Runtime" value={<span className="font-mono">{task ? formatElapsed(elapsedMs) : "00:00:00"}</span>} hint="Since task created" icon={<Clock3 className="h-4 w-4" />} accent="rose" delay={0.1} />
        <MetricCard title="Status" value={task ? STATUS_LABEL[task.status] : "Idle"} hint={`${counts.total} events`} icon={<Activity className="h-4 w-4" />} accent="teal" delay={0.15} />
      </div>

      {/* Controls + progress */}
      {task && (
        <div className="space-y-4 rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-xl">
          <ProgressBar status={task.status} />
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => updateStatus(() => controlTask(task.id, "pause"), "paused")}
              disabled={task.status === "paused" || task.status === "completed" || task.status === "failed" || task.status === "stopped"}
              className="inline-flex items-center gap-2 rounded-xl border border-amber/40 bg-amber/10 px-4 py-2 text-sm font-medium text-amber transition hover:bg-amber/20 hover:glow-amber disabled:opacity-30 disabled:hover:bg-amber/10 disabled:hover:shadow-none"
            >
              <Pause className="h-4 w-4" /> Pause
            </button>
            <button
              onClick={() => updateStatus(() => controlTask(task.id, "resume"), "running")}
              disabled={task.status === "running" || task.status === "completed" || task.status === "failed" || task.status === "stopped"}
              className="inline-flex items-center gap-2 rounded-xl border border-teal/50 bg-teal/10 px-4 py-2 text-sm font-medium text-teal transition hover:bg-teal/20 hover:glow-teal disabled:opacity-30 disabled:hover:bg-teal/10 disabled:hover:shadow-none"
            >
              <Play className="h-4 w-4" /> Resume
            </button>
            <button
              onClick={() => updateStatus(() => controlTask(task.id, "stop"), "stopped")}
              disabled={task.status === "completed" || task.status === "failed" || task.status === "stopped"}
              className="inline-flex items-center gap-2 rounded-xl border border-rose/50 bg-rose/10 px-4 py-2 text-sm font-medium text-rose transition hover:bg-rose/20 hover:glow-rose disabled:opacity-30 disabled:hover:bg-rose/10 disabled:hover:shadow-none"
            >
              <Square className="h-4 w-4" /> Stop
            </button>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => {
                  setTask((t) => (t ? { ...t, status: "awaiting_confirmation" } : t));
                }}
                disabled={task.status === "completed" || task.status === "failed" || task.status === "stopped"}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 px-3 py-1.5 text-xs text-muted-foreground transition hover:text-foreground hover:border-amber/40 disabled:opacity-30"
                title="Simulate HITL request"
              >
                <Sparkles className="h-3.5 w-3.5" /> Simulate HITL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation panel */}
      {task && (
        <ConfirmationPanel
          visible={task.status === "awaiting_confirmation"}
          question={hitlQuestion}
          onDecision={async (approved, note) => {
            try {
              await confirmTask(task.id, approved, note);
              setTask((t) => (t ? { ...t, status: "running" } : t));
            } catch (err) {
              console.error("Failed to send HITL decision:", err);
            }
          }}
        />
      )}

      {/* Main 3-col grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Composer */}
        <div className="space-y-4 xl:col-span-3">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Cpu className="h-4 w-4 text-teal" /> Model
            </div>
            <div className="space-y-2.5">
              <Select
                label="Provider"
                value={provider}
                onChange={(v) => {
                  setProvider(v);
                  const p = providers.find((pp) => pp.id === v);
                  if (p && p.models.length > 0) setModel(p.models[0]);
                }}
                options={providers.map((p) => ({ value: p.id, label: p.label }))}
              />
              <Select
                label="Model"
                value={model}
                onChange={setModel}
                options={models.map((m) => ({ value: m, label: m }))}
              />
              <SegmentedControl
                label="Vision"
                value={vision}
                onChange={(v) => setVision(v as typeof vision)}
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "on", label: "On" },
                  { value: "off", label: "Off" },
                ]}
              />
              <SegmentedControl
                label="Browser"
                value={headless ? "headless" : "visible"}
                onChange={(v) => setHeadless(v === "headless")}
                options={[
                  { value: "visible", label: "Visible" },
                  { value: "headless", label: "Headless" },
                ]}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Send className="h-4 w-4 text-teal" /> Task instruction
            </div>
            <textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              rows={5}
              placeholder="Describe what the agent should accomplish…"
              style={{ color: 'var(--foreground)', caretColor: 'var(--teal)', backgroundColor: 'rgba(20, 20, 30, 0.85)' }}
              className="w-full resize-none rounded-xl border border-border/60 p-3 text-sm focus:border-teal/50 focus:outline-none focus:ring-1 focus:ring-teal/40"
            />

            <div className="mt-3">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Quick start</div>
              <div className="grid grid-cols-2 gap-1.5">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.title}
                    onClick={() => setInstruction(t.body)}
                    className="group rounded-lg border border-border/60 bg-background/40 p-2 text-left text-[11px] transition hover:border-teal/40 hover:bg-teal/5"
                  >
                    <div className="flex items-center gap-1 font-medium text-foreground">
                      <Sparkles className="h-3 w-3 text-amber" /> {t.title}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-muted-foreground">{t.body}</div>
                  </button>
                ))}
              </div>
            </div>

            {task ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  onFiles(e.dataTransfer.files);
                }}
                className={`mt-3 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 py-4 text-center text-xs transition ${
                  drag ? "border-teal bg-teal/10" : "border-border/60 bg-background/40 hover:border-teal/40"
                }`}
              >
                <Upload className="h-4 w-4 text-teal" />
                <div className="font-medium text-foreground">Drop files to attach</div>
                <div className="text-[10px] text-muted-foreground">CSV, PDF, images. Sent to /api/tasks/{task.id}/files</div>
                <input type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
              </label>
            ) : (
              <div className="mt-3 p-3 rounded-xl border border-border/40 bg-background/20 text-center text-[10px] text-muted-foreground">
                Launch the agent to attach files.
              </div>
            )}

            <button
              onClick={handleLaunch}
              disabled={isLaunching || !instruction.trim()}
              className="mt-3 w-full rounded-xl bg-gradient-accent px-4 py-2.5 text-sm font-semibold text-background shadow-lg shadow-teal/30 transition hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100"
            >
              {isLaunching ? "Launching..." : "Launch agent"}
            </button>
          </div>
        </div>

        {/* Browser live view */}
        <div className="xl:col-span-6">
          <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Globe className="h-4 w-4 text-teal" /> Live browser
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setFit((f) => (f === "fit" ? "original" : "fit"))}
                  className="grid h-7 w-7 place-items-center rounded-md border border-border/60 text-muted-foreground transition hover:text-foreground hover:border-teal/50"
                  title="Toggle scale"
                >
                  {fit === "fit" ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                </button>
                {task && (
                  <button
                    onClick={() => {
                      setShotKey((k) => k + 1);
                      setHasScreenshot(true);
                    }}
                    className="grid h-7 w-7 place-items-center rounded-md border border-border/60 text-muted-foreground transition hover:text-foreground hover:border-teal/50"
                    title="Refresh screenshot"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Browser chrome */}
            <div className="p-4">
              <div className="overflow-hidden rounded-xl border border-border/60 bg-background/80 shadow-2xl relative">
                <div className="flex items-center gap-2 border-b border-border/60 bg-card/85 px-3 py-2">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <div className="mx-2 flex flex-1 items-center gap-2 rounded-md border border-border/60 bg-background/90 px-2.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-mono text-[11px] text-muted-foreground truncate select-all">{currentUrl}</span>
                  </div>
                </div>

                <div className="relative overflow-hidden bg-background">
                  {/* Scanline CRT overlay effect (from StitchAI) */}
                  <div className="absolute inset-0 pointer-events-none scanline-overlay z-10" />

                  {task && hasScreenshot ? (
                    <div className="relative flex justify-center bg-[#15151b]">
                      <img
                        key={shotKey}
                        src={screenshotUrl(task.id)}
                        onError={() => setHasScreenshot(false)}
                        alt="Live agent browser view"
                        className={`object-contain transition-opacity duration-300 ${
                          fit === "fit" ? "h-[420px] w-full" : "w-full h-auto"
                        }`}
                      />
                      {/* Pulse circle for mouse/agent action overlay */}
                      {task.status === "running" && (
                        <motion.div
                          animate={{ x: [0, 60, -40, 80, 0], y: [0, 40, -10, 30, 0] }}
                          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                          className="pointer-events-none absolute left-1/2 top-1/2 z-20"
                        >
                          <div className="h-4 w-4 rounded-full bg-rose-500 ring-4 ring-rose-500/30 animate-pulse" />
                          <MousePointerClick className="h-5 w-5 text-rose-500 drop-shadow-md -mt-1 -ml-1" />
                        </motion.div>
                      )}
                    </div>
                  ) : (
                    /* Faux fallback browser page styling when idle / loading */
                    <div className={`relative flex flex-col justify-center items-center p-8 bg-gradient-to-br from-card/30 to-background/50 text-center ${
                      fit === "fit" ? "h-[420px]" : "h-[560px]"
                    }`}>
                      <Globe className="h-12 w-12 text-teal/40 animate-pulse mb-3" />
                      <div className="text-sm font-medium text-foreground/80">
                        {task ? "Initializing browser session..." : "Agent Idle"}
                      </div>
                      <div className="text-xs text-muted-foreground max-w-xs mt-1 leading-relaxed">
                        {task 
                          ? "Connecting to virtual environment. Waiting for first DOM activity..." 
                          : "Describe your objective on the left pane and launch to view the agent navigation."
                        }
                      </div>
                    </div>
                  )}

                  {/* Remote Playback Controls (Manus style) */}
                  <div className="h-12 bg-[#0e0e12] border-t border-border/40 flex items-center justify-between px-6 z-20 relative">
                    <div className="flex items-center gap-4 text-muted-foreground">
                      <button className="hover:text-teal transition"><SkipBack className="h-4 w-4" /></button>
                      <button 
                        className="hover:text-teal transition"
                        disabled={!task}
                        onClick={() => {
                          if (!task) return;
                          if (task.status === "paused") {
                            updateStatus(() => controlTask(task.id, "resume"), "running");
                          } else {
                            updateStatus(() => controlTask(task.id, "pause"), "paused");
                          }
                        }}
                      >
                        {task?.status === "paused" ? <Play className="h-4.5 w-4.5" /> : <Pause className="h-4.5 w-4.5" />}
                      </button>
                      <button className="hover:text-teal transition"><SkipForward className="h-4 w-4" /></button>
                    </div>

                    <div className="flex-1 max-w-md mx-8 flex items-center gap-3">
                      <div className="flex-1 h-1 bg-[#262630] rounded-full relative">
                        <div 
                          className="absolute left-0 top-0 bottom-0 bg-teal rounded-full transition-all duration-500" 
                          style={{ 
                            width: task?.status === "completed" 
                              ? "100%" 
                              : task?.status === "running" 
                                ? "70%" 
                                : task?.status === "paused" 
                                  ? "45%" 
                                  : "0%" 
                          }} 
                        />
                      </div>
                      <span className="text-xs font-bold text-teal flex items-center gap-1 select-none shrink-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal pulse-dot animate-pulse" />
                        LIVE
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-muted-foreground">
                      <button className="hover:text-teal transition"><Settings className="h-4 w-4" /></button>
                      <button 
                        className="hover:text-teal transition"
                        onClick={() => setFit((f) => (f === "fit" ? "original" : "fit"))}
                      >
                        <Maximize2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Log terminal */}
        <div className="xl:col-span-3">
          <div className="flex h-full flex-col rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Terminal className="h-4 w-4 text-teal" /> Event log
              </div>
              {task && (
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-[11px] text-muted-foreground transition hover:text-foreground hover:border-teal/50"
                >
                  <Download className="h-3 w-3" /> JSON
                </button>
              )}
            </div>
            <div className="border-b border-border/60 px-3 py-2">
              <div className="flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-2 py-1.5">
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter events…"
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                />
              </div>
            </div>
            <div ref={logRef} className="scrollbar-thin h-[480px] overflow-y-auto bg-background/40 p-2">
              {filtered.map((e, i) => (
                <LogLine key={i} event={e} />
              ))}
              {filtered.length === 0 && (
                <div className="grid h-full place-items-center text-xs text-muted-foreground py-10">
                  {task ? "No events match filter." : "Agent idle. Waiting for task..."}
                </div>
              )}
            </div>
            <div className="border-t border-border/60 px-3 py-2 font-mono text-[10px] text-muted-foreground flex justify-between">
              <span>streaming</span>
              <span>{events.length} events</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-lg border border-border/60 px-3 py-2 pr-8 text-sm focus:border-teal/50 focus:outline-none focus:ring-1 focus:ring-teal/40"
          style={{ color: 'var(--foreground)', backgroundColor: 'rgba(20, 20, 30, 0.85)' }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} className="bg-card text-foreground">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>
    </div>
  );
}

function SegmentedControl({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="flex rounded-lg border border-border/60 bg-background/60 p-0.5">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={`relative flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                active ? "text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {active && (
                <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-md bg-gradient-accent" />
              )}
              <span className="relative">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

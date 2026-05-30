import { motion } from "framer-motion";
import { BrainCircuit, MonitorPlay, Pause, Play, Square, Terminal, Wifi } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import BrowserPreview from "./components/BrowserPreview";
import LiveLogs from "./components/LiveLogs";
import MemoryPanel from "./components/MemoryPanel";
import ModelSelector from "./components/ModelSelector";
import StatusPill from "./components/StatusPill";
import TaskComposer from "./components/TaskComposer";
import TaskHistory from "./components/TaskHistory";
import { API_BASE, controlTask, createTask, listModels, listTasks } from "./lib/api";
import type { ProviderOption, TaskEvent, TaskRecord } from "./types";

export default function App() {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [activeTask, setActiveTask] = useState<TaskRecord | null>(null);
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [provider, setProvider] = useState("ollama");
  const [model, setModel] = useState("llama3.1:8b");
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [vision, setVision] = useState<"auto" | boolean>("auto");
  const [headless, setHeadless] = useState(false);
  const [busy, setBusy] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    listModels()
      .then((providers) => {
        setProviders(providers);
        const defaultProvider = providers.find((item) => item.id === provider) ?? providers[0];
        if (defaultProvider) {
          setProvider(defaultProvider.id);
          setModel(defaultProvider.models[0]);
        }
      })
      .catch((error) => {
        setApiError(`Unable to load provider details: ${error.message}`);
        setProviders([]);
      });

    listTasks().then(setTasks).catch(() => setTasks([]));
  }, []);

  useEffect(() => {
    if (!activeTask) return;
    setEvents([]);
    const stream = new EventSource(`${API_BASE}/api/tasks/${activeTask.id}/events`);
    stream.onmessage = (event) => {
      const parsed = JSON.parse(event.data) as TaskEvent;
      setEvents((current) => [...current.slice(-300), parsed]);
      if (["result", "error", "status"].includes(parsed.type)) {
        listTasks().then((next) => {
          setTasks(next);
          setActiveTask(next.find((task) => task.id === activeTask.id) ?? activeTask);
        });
      }
    };
    return () => stream.close();
  }, [activeTask?.id]);

  const lastEvent = events[events.length - 1];
  const activeStatus = activeTask?.status ?? "queued";
  const selectedProvider = useMemo(
    () => providers.find((item) => item.id === provider),
    [providers, provider]
  );
  const activeTaskProgress = {
    queued: 5,
    planning: 25,
    running: 65,
    paused: 65,
    awaiting_confirmation: 45,
    completed: 100,
    failed: 100,
    stopped: 100,
  }[activeStatus] ?? 0;
  const activeTaskActions = events.filter((event) => event.type === "action").length;
  const activeTaskObservations = events.filter((event) => event.type === "observation").length;
  const activeTaskStatusText = activeTask ? `${activeTask.provider} · ${activeTask.model}` : "No active task"

  async function handleStart(instruction: string) {
    setBusy(true);
    try {
      const task = await createTask({
        instruction,
        model: { provider, model, use_vision: vision },
        browser: { headless, record_video: true }
      });
      setActiveTask(task);
      setTasks((current) => [task, ...current]);
    } finally {
      setBusy(false);
    }
  }

  async function handleControl(action: "pause" | "resume" | "stop") {
    if (!activeTask) return;
    await controlTask(activeTask.id, action);
    const next = await listTasks();
    setTasks(next);
    setActiveTask(next.find((task) => task.id === activeTask.id) ?? activeTask);
  }

  return (
    <main className="min-h-screen bg-ink text-zinc-100">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(94,234,212,0.11),transparent_30%),radial-gradient(circle_at_82%_7%,rgba(251,113,133,0.10),transparent_25%),linear-gradient(135deg,#080a0f_0%,#111318_45%,#0b0d12_100%)]" />
      <section className="relative mx-auto flex min-h-screen w-full max-w-[1720px] flex-col gap-4 px-4 py-4 lg:px-6">
        <header className="flex flex-col gap-3 rounded-lg border border-line bg-panel px-4 py-3 shadow-glow backdrop-blur-xl md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-signal/35 bg-signal/10">
              <BrainCircuit className="h-5 w-5 text-signal" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Vaibhav Browser Agent</h1>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Wifi className="h-3.5 w-3.5 text-emerald-300" />
                <span>{lastEvent?.message ?? "Idle"}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={activeStatus} />
            <button
              title="Pause"
              onClick={() => handleControl("pause")}
              disabled={!activeTask || activeStatus !== "running"}
              className="icon-button"
            >
              <Pause className="h-4 w-4" />
            </button>
            <button
              title="Resume"
              onClick={() => handleControl("resume")}
              disabled={!activeTask || activeStatus !== "paused"}
              className="icon-button"
            >
              <Play className="h-4 w-4" />
            </button>
            <button
              title="Stop"
              onClick={() => handleControl("stop")}
              disabled={!activeTask}
              className="icon-button danger"
            >
              <Square className="h-4 w-4" />
            </button>
          </div>
          {apiError ? (
            <div className="rounded-lg border border-rose-400/30 bg-rose-400/5 px-3 py-2 text-sm text-rose-200">
              {apiError}
            </div>
          ) : null}
        </header>

        <div className="grid flex-1 grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)_380px]">
          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="panel flex flex-col gap-4"
          >
            <TaskComposer onStart={handleStart} disabled={busy} />
            <ModelSelector
              providers={providers}
              selectedProvider={provider}
              selectedModel={model}
              selectedProviderData={selectedProvider}
              vision={vision}
              headless={headless}
              onProviderChange={(nextProvider) => {
                setProvider(nextProvider);
                const next = providers.find((item) => item.id === nextProvider);
                if (next?.models[0]) setModel(next.models[0]);
              }}
              onModelChange={setModel}
              onVisionChange={setVision}
              onHeadlessChange={setHeadless}
            />
            <TaskHistory tasks={tasks} activeTaskId={activeTask?.id} onSelect={setActiveTask} />
          </motion.aside>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="panel min-h-[520px]"
          >
            <div className="mb-4 rounded-3xl border border-line bg-black/30 p-4 shadow-inner">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">Active workflow</p>
                  <h2 className="mt-2 text-xl font-semibold text-white line-clamp-2">
                    {activeTask?.instruction ?? "Start a new task to see progress here"}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={activeStatus} />
                  <span className="rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-zinc-300">
                    {activeTaskStatusText}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                <div className="grid gap-2 text-sm text-zinc-400">
                  <div>{lastEvent?.message ?? "Waiting for the agent to start..."}</div>
                  <div className="flex flex-wrap gap-2 text-xs text-zinc-500">
                    <span>{activeTaskActions} actions</span>
                    <span>{activeTaskObservations} observations</span>
                    <span>{activeTask ? new Date(activeTask.updated_at).toLocaleTimeString() : "—"} updated</span>
                  </div>
                </div>
                <div className="overflow-hidden rounded-full border border-line bg-white/5 h-3">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-signal to-teal-300 transition-all duration-300"
                    style={{ width: `${activeTaskProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <BrowserPreview task={activeTask} events={events} />
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex min-h-[520px] flex-col gap-4"
          >
            <section className="panel flex min-h-[340px] flex-1 flex-col">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-200">
                <Terminal className="h-4 w-4 text-amberline" />
                <span>Logs</span>
              </div>
              <LiveLogs events={events} />
            </section>
            <MemoryPanel />
          </motion.aside>
        </div>
      </section>
    </main>
  );
}


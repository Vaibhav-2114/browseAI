from __future__ import annotations

import json
import traceback
from pathlib import Path
from typing import TYPE_CHECKING

from agents.llm import LLMFactory
from agents.memory_agent import MemoryAgent
from agents.planner import PlannerAgent
from agents.prompts import AGENT_SYSTEM_EXTENSION, build_execution_prompt
from agents.recovery import RecoveryAgent
from agents.tools import build_browser_use_tools
from backend.database import Database
from backend.schemas import EventType, TaskCreateRequest, TaskStatus
from browser.recording import TaskRecorder
from browser.security import requires_human_confirmation
from browser.session import BrowserSessionFactory
from config.settings import Settings
from memory.sqlite_store import SQLiteMemoryStore
from memory.vault import CredentialVault
from memory.vector_store import VectorMemoryStore

if TYPE_CHECKING:
    from backend.runtime import TaskControl


class TaskExecutionAgent:
    """End-to-end autonomous task runner backed by browser-use."""

    def __init__(self, settings: Settings, database: Database, emit):
        self.settings = settings
        self.database = database
        self.emit = emit
        self.planner = PlannerAgent()
        self.recovery = RecoveryAgent()
        self.memory_agent = MemoryAgent(SQLiteMemoryStore(database), VectorMemoryStore(settings))
        self.llm_factory = LLMFactory(settings)
        self.browser_factory = BrowserSessionFactory(settings)
        self.vault = CredentialVault(settings, database)

    async def run(self, *, task_id: str, request: TaskCreateRequest, control: TaskControl) -> str:
        await control.resume.wait()
        memories = await self.memory_agent.recall(request.instruction)
        plan = self.planner.create_plan(request.instruction, memories)
        await self.emit(
            task_id,
            EventType.plan,
            "Plan created",
            {"objective": plan.objective, "steps": plan.steps, "memories": memories},
        )

        if self.settings.safe_mode and requires_human_confirmation(request.instruction):
            await self.emit(
                task_id,
                "safety",
                "Task includes a potentially irreversible step. The agent will ask before final action.",
            )

        await self.database.update_task(task_id, status=TaskStatus.running)
        await self.emit(task_id, EventType.status, "Browser task starting")

        prompt = build_execution_prompt(
            instruction=request.instruction,
            plan=plan.steps,
            memories=memories,
            safe_mode=self.settings.safe_mode,
        )
        browser_options = request.browser
        if browser_options.session_id == "default":
            browser_options = browser_options.model_copy(update={"session_id": task_id})
        browser = self.browser_factory.create_browser(task_id=task_id, options=browser_options)
        llm = self.llm_factory.create(
            provider=request.model.provider,
            model=request.model.model,
            temperature=request.model.temperature,
        )
        tools = build_browser_use_tools(task_id, self.memory_agent, self.emit)
        sensitive_data = await self.vault.sensitive_data_for_task(request.browser.allowed_domains)
        recorder = TaskRecorder(self.settings.browser_recordings_dir, task_id)

        conversation_path = self.settings.conversations_dir / f"{task_id}.json"
        self.settings.conversations_dir.mkdir(parents=True, exist_ok=True)
        gif_path = self.settings.browser_recordings_dir / task_id / "replay.gif"
        gif_path.parent.mkdir(parents=True, exist_ok=True)

        async def on_step(browser_state, agent_output, step_number: int) -> None:
            url = self._safe_attr(browser_state, "url") or self._safe_attr(browser_state, "current_url")
            title = self._safe_attr(browser_state, "title")
            payload = {
                "step": step_number,
                "url": url,
                "title": title,
                "state": self._compact(browser_state),
                "agent_output": self._compact(agent_output),
            }
            recorder.append("step", payload)
            await self.emit(task_id, EventType.observation, f"Step {step_number}: browser state observed", payload)

        async def should_stop() -> bool:
            if control.cancel.is_set():
                return True
            if not control.resume.is_set():
                await self.emit(task_id, EventType.status, "Task paused inside browser-use loop")
                await control.resume.wait()
            return control.cancel.is_set()

        try:
            from browser_use import Agent as BrowserUseAgent
        except ImportError as exc:
            raise RuntimeError("browser-use is required. Run `pip install -r requirements.txt`.") from exc

        agent_kwargs = {
            "task": prompt,
            "browser": browser,
            "llm": llm,
            "use_vision": request.model.use_vision
            if request.model.use_vision is not None
            else ("auto" if self.settings.vision_enabled else False),
            "vision_detail_level": self.settings.vision_detail_level,
            "max_failures": self.settings.max_failures,
            "extend_system_message": AGENT_SYSTEM_EXTENSION,
            "save_conversation_path": str(conversation_path),
            "generate_gif": str(gif_path),
            "available_file_paths": request.browser.available_file_paths,
            "sensitive_data": sensitive_data or None,
            "calculate_cost": True,
            "register_new_step_callback": on_step,
            "register_should_stop_callback": should_stop,
        }
        if tools is not None:
            agent_kwargs["tools"] = tools

        # Provide a fallback LLM to browser-use if Ollama is configured but unreachable.
        try:
            if (request.model.provider or self.settings.llm_provider or "").lower() == "ollama":
                if self.settings.openai_api_key:
                    try:
                        from browser_use import ChatOpenAI

                        agent_kwargs["fallback_llm"] = ChatOpenAI(
                            model=self.settings.llm_model, temperature=self.settings.llm_temperature, api_key=self.settings.openai_api_key
                        )
                    except Exception:
                        # If browser_use.ChatOpenAI isn't available, skip fallback configuration.
                        pass
        except Exception:
            pass

        await self.emit(
            task_id,
            EventType.browser,
            "Launching browser-use agent",
            {
                "provider": request.model.provider or self.settings.llm_provider,
                "model": request.model.model or self.settings.llm_model,
            },
        )

        history = None
        try:
            agent = BrowserUseAgent(**agent_kwargs)
            history = await agent.run(max_steps=self.settings.max_steps)
        except Exception as exc:
            advice = self.recovery.advise(str(exc), attempts=1)
            await self.emit(
                task_id,
                EventType.recovery,
                "Agent error; recovery advice generated",
                {
                    "error": str(exc),
                    "traceback": traceback.format_exc(),
                    "retry": advice.should_retry,
                    "strategy": advice.strategy,
                },
            )
            raise
        finally:
            if control.cancel.is_set():
                await self.emit(task_id, EventType.status, "Cancellation requested")

        result = self._summarize_history(history)
        recorder.append("result", {"result": result})
        await self.memory_agent.remember(
            "task_result",
            f"Task: {request.instruction}\nResult: {result}",
            {"task_id": task_id},
        )
        await self._register_latest_screenshot(task_id)
        return result

    def _safe_attr(self, value, attr: str) -> str | None:
        try:
            item = getattr(value, attr, None)
            return str(item) if item is not None else None
        except Exception:
            return None

    def _compact(self, value) -> str:
        try:
            if hasattr(value, "model_dump_json"):
                return value.model_dump_json()[:4000]
            if hasattr(value, "model_dump"):
                return json.dumps(value.model_dump(), default=str)[:4000]
            return str(value)[:4000]
        except Exception:
            return "<unserializable>"

    def _summarize_history(self, history) -> str:
        if history is None:
            return "Task finished without a browser-use history object."
        for attr in ("final_result", "result", "extracted_content"):
            value = getattr(history, attr, None)
            if callable(value):
                try:
                    value = value()
                except TypeError:
                    continue
            if value:
                return str(value)

        all_results = getattr(history, "all_results", None)
        if all_results:
            summaries: list[str] = []
            for item in all_results:
                if item is None:
                    continue
                error = getattr(item, "error", None)
                if error:
                    continue
                long_term_memory = getattr(item, "long_term_memory", None)
                if long_term_memory:
                    summaries.append(str(long_term_memory))
                    continue
                extracted_content = getattr(item, "extracted_content", None)
                if extracted_content:
                    summaries.append(str(extracted_content))
                    continue
                result = getattr(item, "result", None)
                if result:
                    summaries.append(str(result))
                    continue
            if summaries:
                return "\n".join(summaries)[:4000]

        return "Task finished without a browser-use history object."

    async def _register_latest_screenshot(self, task_id: str) -> None:
        path = Path("data/screenshots") / f"{task_id}.png"
        if path.exists():
            await self.database.save_screenshot(task_id, str(path))
            await self.emit(task_id, EventType.screenshot, "Latest screenshot registered", {"path": str(path)})

import sys
import asyncio

# ─── Fix: Force ProactorEventLoop on Windows ────────────────────────
# uvicorn 0.48 has a bug in `uvicorn.loops.asyncio.asyncio_loop_factory`:
#   when `use_subprocess=True` (i.e. --reload), it returns SelectorEventLoop
#   instead of ProactorEventLoop on Windows.  SelectorEventLoop does NOT
#   support asyncio.create_subprocess_exec, which browser-use needs to
#   launch Chrome.  We patch the factory here so it always returns
#   ProactorEventLoop on Windows regardless of the use_subprocess flag.
if sys.platform == "win32":
    try:
        import uvicorn.loops.asyncio as _uvicorn_asyncio

        def _proactor_loop_factory(use_subprocess: bool = False):
            """Always return ProactorEventLoop on Windows."""
            return asyncio.ProactorEventLoop

        _uvicorn_asyncio.asyncio_loop_factory = _proactor_loop_factory
    except Exception:
        pass

    # Also set the policy as an extra safety net (deprecated in 3.16 but still works)
    try:
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    except Exception:
        pass

from backend.app import create_app

app = create_app()


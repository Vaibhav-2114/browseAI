import sys
import asyncio

from backend.app import create_app

# Ensure subprocess support for asyncio on Windows (required by browser-use)
if sys.platform.startswith("win"):
	try:
		asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
	except Exception:
		# If setting the policy fails, continue and let the runtime report the problem.
		pass


app = create_app()


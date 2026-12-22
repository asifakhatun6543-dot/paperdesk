"""Small public API. Keep the desktop queue, settings and filesystem routes private."""
import asyncio
from collections import deque
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import signal
import sys
import tempfile
from time import monotonic

from fastapi import FastAPI, Request
from starlette.responses import FileResponse, JSONResponse, Response
from worker import public_link, MAX_BYTES

SITE = "https://pdfwithlove.in"
HEADERS = {"Access-Control-Allow-Origin": SITE, "Vary": "Origin", "Cache-Control": "no-store",
           "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type",
           "X-Content-Type-Options": "nosniff"}
api = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
capacity = asyncio.Semaphore(2)
recent = deque()


def reserve_transfer(size):
    """Cap completed file responses per UTC day, including cancelled transfers."""
    directory = os.getenv("STATE_DIRECTORY")
    if not directory:
        return True  # Development. Production supplies a private systemd state directory.
    ledger = Path(directory) / "transfer.json"
    today = datetime.now(timezone.utc).date().isoformat()
    used = json.loads(ledger.read_text()).get(today, 0) if ledger.exists() else 0
    if used + size > 200 * 1024**3:
        return False
    temp = ledger.with_suffix(".new")
    temp.write_text(json.dumps({today: used + size}))
    temp.replace(ledger)
    return True


async def execute(job, folder):
    proc = await asyncio.create_subprocess_exec(
        sys.executable, str(Path(__file__).with_name("worker.py").resolve()),
        cwd=folder, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL, start_new_session=True)
    try:
        output, _ = await asyncio.wait_for(proc.communicate(json.dumps(job).encode()),
                                           150 if "format_id" in job else 40)
        if proc.returncode:
            raise ValueError()
        return json.loads(output)
    finally:
        if proc.returncode is None:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            await proc.wait()


def answer(message, code):
    return JSONResponse({"error": message}, status_code=code, headers=HEADERS)


class TemporaryVideo(FileResponse):
    async def __call__(self, scope, receive, send):
        try:
            await super().__call__(scope, receive, send)
        finally:
            capacity.release()
            self.tmp.cleanup()


@api.get("/health")
async def health():
    return {"ok": True, "engine": "universal-video-downloader"}


@api.api_route("/api/extract", methods=["POST", "OPTIONS"])
@api.api_route("/api/file", methods=["POST", "OPTIONS"])
async def handle(request: Request):
    h = request.headers
    if h.get("origin") != SITE:
        return Response(status_code=403)
    if request.method == "OPTIONS":
        return Response(status_code=204, headers=HEADERS)
    try:
        if not 0 < int(h.get("content-length", "0")) <= 4096 or h.get("content-type","").split(";")[0] != "application/json":
            raise ValueError()
        data = await request.json()
        download = request.url.path.endswith("/file")
        if not isinstance(data, dict) or set(data) != ({"url","format_id"} if download else {"url"}):
            raise ValueError()
        if download and (not isinstance(data["format_id"], str) or not data["format_id"]):
            raise ValueError()
        data["url"] = public_link(data["url"])
    except (KeyError, ValueError, TypeError, RecursionError):
        return answer("Use an original, public post URL.", 400)

    # Single Uvicorn worker. Origin is a browser check, not authentication.
    now = monotonic()
    while recent and now - recent[0][0] > 60:
        recent.popleft()
    ip = request.client.host if request.client else "unknown"
    if capacity.locked() or len(recent) >= 24 or sum(host == ip for _, host in recent) >= 8:
        return answer("Service busy.", 429)
    recent.append((now, ip))
    await capacity.acquire()
    tmp = None
    streaming = False
    try:
        tmp = tempfile.TemporaryDirectory()
        result = await execute(data, tmp.name)
        if not download:
            return JSONResponse(result, headers=HEADERS)
        if result.get("file") not in ("clip.mp4", "clip.webm"):
            raise ValueError()
        path = Path(tmp.name) / result["file"]
        if path.is_symlink() or not path.is_file() or not 0 < path.stat().st_size <= MAX_BYTES:
            raise ValueError()
        if not reserve_transfer(path.stat().st_size):
            return answer("Daily transfer limit reached.", 429)
        response = TemporaryVideo(path, media_type="video/" + path.suffix[1:],
                                  filename="video" + path.suffix, headers=HEADERS)
        response.tmp = tmp
        streaming = True
        return response
    except TimeoutError:
        return answer("Timed out.", 504)
    except (ValueError, OSError):
        return answer("No suitable public video available.", 422)
    finally:
        if not streaming:
            capacity.release()
            if tmp:
                tmp.cleanup()

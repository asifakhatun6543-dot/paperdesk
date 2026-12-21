"""Single-process localhost launcher, with precompiled React assets."""
import asyncio
import secrets
import tempfile
import os
import sys
import shutil
import threading
import webbrowser
from pathlib import Path

import uvicorn
from fastapi.staticfiles import StaticFiles
from starlette.requests import Request
from starlette.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response
from media_server import public_link
from video_helper import SITE, HostedLog
from uvd_source import YtDlpSource

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
PORT = 8765
os.environ["BIND"] = "127.0.0.1"
output = Path(os.environ.get('UVD_OUTPUT', Path.home() / 'Downloads' / 'PDFWITHLOVE'))
output.mkdir(parents=True, exist_ok=True)
os.environ["DOWNLOAD_PATH"] = str(output.resolve())
if not shutil.which("ffmpeg") and os.name == 'nt':
    import imageio_ffmpeg
    tools = ROOT / "storage" / "bin"
    tools.mkdir(parents=True, exist_ok=True)
    exe = tools / "ffmpeg.exe"
    if not exe.exists():
        shutil.copyfile(imageio_ffmpeg.get_ffmpeg_exe(), exe)
    os.environ["FFMPEG_PATH"] = str(tools)
    os.environ["PATH"] = str(tools) + os.pathsep + os.environ.get("PATH", "")
from main import app
web = ROOT / "web"
if not web.exists():
    web = ROOT.parent / "frontend" / "dist"
app.mount("/", StaticFiles(directory=web, html=True), name="web")
hosts = {"127.0.0.1:8765", "localhost:8765"}
secret = secrets.token_urlsafe(32)
pair_url = f"{SITE}/?tool=video&mode=local#helper={PORT}.{secret}"
busy = asyncio.Lock()


async def bridge(request):
    """Only the paired PDFWITHLOVE tab may use this route. Never expose the queue."""
    h = request.headers
    if h.get("origin") != SITE:
        return Response(status_code=403)
    headers = {"Access-Control-Allow-Origin": SITE, "Cache-Control": "no-store",
               "Vary": "Origin", "Access-Control-Allow-Private-Network": "true",
               "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type, X-PWL"}

    def reply(data, status=200):
        return JSONResponse(data, status_code=status, headers=headers)

    if request.method == "OPTIONS":
        return Response(status_code=204, headers=headers)
    if request.method != "POST" or not secrets.compare_digest(
            h.get("x-pwl", "").encode(), secret.encode()):
        return reply({"error": "Please reconnect from the local app."}, 403)
    try:
        if h.get("content-type", "").split(";")[0] != "application/json" or not 0 < int(h.get("content-length", "0")) <= 4096:
            raise ValueError()
        data = await request.json()
        if data == {"ping": True}:
            return reply({"ready": True})
        url = public_link(data["url"])
        if set(data) - {"url", "format"} or ("format" in data and not isinstance(data["format"], str)):
            raise ValueError()
    except (TypeError, KeyError, AttributeError, ValueError):
        return reply({"error": "Use the original link to a public video."}, 400)
    if busy.locked():
        return reply({"error": "A local video is already processing."}, 429)
    async with busy:
        try:
            with tempfile.TemporaryDirectory(dir=output) as folder:
                source = YtDlpSource(Path(folder), None, HostedLog())
                if "format" not in data:
                    return reply(await source.qualities(url))
                file = Path(await source.download(url, folder, data["format"]))
                dest = output / file.name
                if dest.exists():
                    dest = output / f"{file.stem}-{secrets.token_hex(4)}{file.suffix}"
                file.rename(dest)
                return reply({"saved": True})
        except Exception:
            return reply({"error": "Local download unavailable. Check the public link, permissions and available quality."}, 422)


async def local(scope, receive, send):
    if scope["type"] in ("http","websocket"):
        h = dict(scope['headers'])
        host = h.get(b'host',b'').decode('latin1')
        origin = h.get(b'origin')
        if host in hosts and scope['type'] == 'http' and scope['path'] == '/video':
            response = await bridge(Request(scope, receive))
            return await response(scope, receive, send)
        if host not in hosts or (origin and origin != ('http://'+host).encode()) or h.get(b'sec-fetch-site') == b'cross-site':
            if scope['type'] == 'websocket':
                return await send({'type':'websocket.close','code':1008})
            return await PlainTextResponse('Local access only', status_code=403)(scope, receive, send)
        if scope['type'] == 'http' and scope['path'] == '/' and scope['method'] == 'GET':
            link = f'<a style="display:block;padding:12px;text-align:center;color:white;background:#214bc0" href="{pair_url}" rel="noreferrer">Open PDFWITHLOVE in Local mode ↗</a>'
            html = (web / 'index.html').read_text(encoding='utf8').replace('<body>', '<body>' + link)
            return await HTMLResponse(html, headers={"Cache-Control": "no-store", "X-Frame-Options": "DENY",
                                                     "Referrer-Policy": "no-referrer"})(scope, receive, send)
    await app(scope, receive, send)

if __name__ == "__main__":
    url = f"http://127.0.0.1:{PORT}/"
    server = uvicorn.Server(uvicorn.Config(local, host="127.0.0.1", port=PORT, access_log=False, proxy_headers=False))
    def open_page():
        import time
        for _ in range(200):
            if server.started:
                webbrowser.open(pair_url)
                return
            time.sleep(0.1)
    if '--no-browser' not in sys.argv:
        threading.Thread(target=open_page, daemon=True).start()
    print("For the standalone app or to reconnect, open", url, "and keep this window open. Press Ctrl+C to stop.", flush=True)
    server.run()

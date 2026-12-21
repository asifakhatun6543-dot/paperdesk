"""Optional desktop companion for PDFWITHLOVE. Run with python video_helper.py."""
import json
import os
import re
import secrets
import shutil
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

SITE = "https://pdfwithlove.in"
HOSTS = {"youtube.com", "youtu.be", "youtube-nocookie.com", "instagram.com",
         "facebook.com", "fb.watch", "fb.com"}
TOKEN = secrets.token_urlsafe(32)
LOCK = threading.Lock()
DEST = Path.home() / "Downloads" / "PDFWITHLOVE"


def validate(url):
    u = urlsplit(url)
    if (u.scheme != "https" or u.netloc.lower() not in {
            prefix + host for host in HOSTS for prefix in ("", "www.", "m.", "music.")}
            or not u.path.strip("/") or "\\" in url or any(c.isspace() for c in url)):
        raise ValueError("Use a public YouTube, Instagram or Facebook video link.")
    return url


def allowed(info, *, incomplete=False):
    if (info.get("age_limit") or 0) > 0 or info.get("availability") not in (None, "public"):
        return "Restricted video"
    if info.get("is_live") or info.get("has_drm") or info.get("live_status") in ("is_upcoming", "is_live"):
        return "Protected or live media"


def choices(info, merge):
    if allowed(info) or info.get("_type", "video") != "video":
        raise ValueError("Choose one unrestricted recorded video.")
    formats = [f for f in info.get("formats", []) if not f.get("has_drm")
               and f.get("protocol") in ("https", "m3u8_native")
               and f.get("url", "").startswith("https://")
               and f.get("ext") in ("mp4", "webm", "m4a")
               and re.fullmatch(r"[\w.-]+", str(f.get("format_id", "")), re.ASCII)]
    audio = [f for f in formats if f.get("vcodec") == "none" and f.get("acodec") != "none"]
    result = {}
    for f in formats:
        height = f.get("height")
        if not height or f.get("vcodec") == "none" or f["ext"] == "m4a":
            continue
        key, ext = str(f["format_id"]), f["ext"]
        if f.get("acodec") == "none" and audio:
            if not merge:
                continue
            compatible = [a for a in audio if a["ext"] == ("m4a" if ext == "mp4" else "webm")]
            if not compatible:
                continue
            key += "+" + str(compatible[-1]["format_id"])
        label = f'{int(height)}p · {ext.upper()}'
        if f.get("acodec") == "none" and not audio:
            label += " · silent"
        result[int(height)] = {"id": key, "label": label}
    if not result:
        raise ValueError("No usable quality found. Install FFmpeg for separate audio or use the official export.")
    return [result[h] for h in sorted(result, reverse=True)]


class HostedLog:
    """Log categories instead of raw provider errors containing video IDs or URLs."""
    def __init__(self):
        self.seen = set()

    def debug(self, message):
        pass

    def warning(self, message):
        text = message.lower()
        code = next((tag for tag in (
            'age-restricted', 'sign in', 'private video', 'http error 429', 'http error 403',
            'http error 400', 'http error 500', 'http error 502', 'certificate verify failed',
            'timed out', 'name resolution', 'network is unreachable', 'connection refused',
            'connection reset', 'remote end closed', 'unable to download webpage',
            'no supported javascript runtime', 'challenge solving failed',
            'failed to extract any player response', 'no video formats', 'unavailable',
            'requested format is not available'
        ) if tag in text), 'provider error')
        if code not in self.seen:
            self.seen.add(code)
            print('Video service:', code, file=sys.stderr, flush=True)

    error = warning


def options(destination, budget, logger):
    opts = dict(age_limit=0, ignoreconfig=True, noplaylist=True, playlistend=1, quiet=True, no_warnings=True, socket_timeout=15,
                retries=1, extractor_retries=1, restrictfilenames=True, cachedir=False,
                allowed_extractors=["youtube", "instagram", "facebook",
                                    "facebook:reel", "youtube:shorts"],
                match_filter=allowed, overwrites=False,
                outtmpl=str(destination / "%(extractor)s-%(id)s-%(height)sp-%(epoch)s.%(ext)s"))
    if budget:
        def limit(progress):
            if progress.get("downloaded_bytes", 0) > budget:
                raise ValueError("Media exceeds the server limit.")
        opts.update(max_filesize=budget, progress_hooks=[limit], quiet=True, noprogress=True,
                    logger=logger or HostedLog(), no_warnings=False)
    elif logger:
        opts.update(logger=logger, noprogress=True, no_warnings=False)
    return opts


def inspect_video(ydl, url, budget):
    info = ydl.extract_info(url, download=False)
    if not info:
        raise ValueError("No public video found.")
    if budget:
        if info.get("availability") not in (None, "public") or (info.get("duration") or 0) > 900:
            raise ValueError("Choose a short public clip.")
        info["formats"] = [f for f in info.get("formats", []) if f.get("protocol") == "https"
                           and (f.get("filesize") or f.get("filesize_approx") or 0) <= budget]
    formats = choices(info, bool(shutil.which("ffmpeg") and (os.name == "nt" or shutil.which("ffprobe"))))
    return info, formats


def process(data, *, folder=None, budget=None, logger=None):
    from yt_dlp import YoutubeDL
    url = validate(data["url"])
    destination = folder or DEST
    opts = options(destination, budget, logger)
    with YoutubeDL(opts) as ydl:
        info, formats = inspect_video(ydl, url, budget)
    if "format" not in data:
        return {"formats": formats, "title": str(info.get("title", "Video"))[:150]}
    key = data["format"]
    if key not in [item["id"] for item in formats]:
        raise ValueError("This quality changed. Check the link again.")
    destination.mkdir(exist_ok=True, parents=True)
    opts.update(format=key)
    # Reuse the inspected video, without accepting client-supplied media URLs or output paths.
    with YoutubeDL(opts) as ydl:
        result = ydl.process_ie_result(ydl.sanitize_info(info, remove_private_keys=True), download=True)
        if not result or not result.get('requested_downloads'):
            raise ValueError('The video could not be saved. Try a different quality.')
    return {"saved": True}


LOCAL_PAGE = """<!doctype html><meta charset=utf-8><title>PDFWITHLOVE · Local helper</title>
<style>body{font:17px/1.65 system-ui;color:#17223c;background:#f1f6ff;margin:10vh auto;max-width:620px}
main{background:white;padding:34px;border-radius:22px}button,input{padding:13px;font:inherit;border:1px solid #d7deea;border-radius:10px}
button{background:#2654cb;color:white;cursor:pointer;margin:6px}input{width:95%}button:disabled{opacity:.5}</style>
<main><b>PDFWITHLOVE · Desktop</b><h1>Video downloader</h1>
<p>Only use public videos you own or have permission to save. Downloads go to Downloads/PDFWITHLOVE.</p>
<input type=url placeholder="Paste a YouTube, Instagram or Facebook video link" id=link>
<button id=check>Check qualities</button><p id=msg role=status></p><div id=list></div></main>
<script>
const el=id=>document.getElementById(id),token=location.hash.slice(1)
history.replaceState(null,'','/')
el('link').oninput=()=>el('list').replaceChildren()
el('check').onclick=()=>run()
async function run(format){
 el('link').disabled=true
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 if(!format)el('list').replaceChildren()
 el('msg').textContent=format?'Downloading…':'Checking…'
 try{
 const r=await fetch('/video',{method:'POST',headers:{'X-PWL':token,'Content-Type':'application/json'},body:JSON.stringify({url:el('link').value,format})})
 const data=await r.json()
 el('msg').textContent=data.error||data.title||'Saved in Downloads/PDFWITHLOVE.'
 for(const item of data.formats||[]){const b=document.createElement('button');b.textContent=item.label;b.onclick=()=>run(item.id);el('list').append(b)}
 }catch{el('msg').textContent='Restart the helper and open a fresh link.'}
 finally{el('link').disabled=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
</script>"""


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def permitted(self):
        host = f"127.0.0.1:{self.server.server_port}"
        return (self.headers.get("Host") == host and self.path == "/video"
                and self.headers.get("Origin") in (SITE, "http://" + host))

    def reply(self, data, status=200):
        self.send_response(status)
        self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
        self.send_header("Access-Control-Allow-Methods", "POST")
        self.send_header("Access-Control-Allow-Headers", "Content-Type,X-PWL")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_GET(self):
        if self.path != "/" or self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
            return self.send_error(403)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(LOCAL_PAGE.encode())

    def do_OPTIONS(self):
        if not self.permitted():
            return self.send_error(403)
        self.reply({})

    def do_POST(self):
        if not self.permitted() or not secrets.compare_digest(self.headers.get("X-PWL", ""), TOKEN):
            return self.send_error(403)
        if not LOCK.acquire(False):
            return self.reply({"error": "Another task is still running."}, 409)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 8192:
                raise ValueError("Invalid request length.")
            result = process(json.loads(self.rfile.read(length)))
        except ValueError as exc:
            return self.reply({"error": str(exc)[:200]}, 400)
        except Exception:
            return self.reply({"error": "Unable to retrieve this video. Check permissions, update yt-dlp or use official export."}, 422)
        finally:
            LOCK.release()
        self.reply(result)


if __name__ == "__main__":
    try:
        import yt_dlp
    except ImportError:
        raise SystemExit('Install first with python -m pip install -U "yt-dlp[default]"')
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        port = server.server_port
        site = f"{SITE}/?tool=video#helper={port}.{TOKEN}"
        print("Keep this window open. Ctrl+C to stop. Do not share these session links.")
        print("Paired website:", site)
        print("Local fallback if browser pairing is blocked:", f"http://127.0.0.1:{port}/#{TOKEN}")
        webbrowser.open(site)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

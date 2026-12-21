"""Optional hosted yt-dlp endpoint. No login cookies, proxy URLs or saved library."""
import json
import re
import sys
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from video_helper import SITE, HostedLog, process, validate

MAX_BYTES = 128 * 1024 * 1024
SLOTS = threading.BoundedSemaphore(2)
LOCK = threading.Lock()
REQUESTS = []


def public_link(raw):
    """Rebuild supported post URLs without tracking, redirect or access parameters."""
    u = urlsplit(validate(raw))
    host = u.hostname.removeprefix("www.").removeprefix("m.").removeprefix("music.")
    path = u.path.strip("/")
    query = parse_qs(u.query)
    if host in ("youtube.com", "youtu.be", "youtube-nocookie.com"):
        key = query.get("v", [""])[0] if path == "watch" else path.split("/")[-1]
        if re.fullmatch(r"[\w-]{11}", key, re.ASCII):
            return "https://www.youtube.com/watch?v=" + key
    if host == "instagram.com":
        post = re.fullmatch(r"(?:[\w.]+/)?(reels?|p|tv)/([\w-]+)", path, re.ASCII)
        if post:
            kind = "reel" if post[1] == "reels" else post[1]
            return f"https://www.instagram.com/{kind}/{post[2]}/"
    if host in ("facebook.com", "fb.com"):
        if re.fullmatch(r"(reel|[\w.]+/videos)/[0-9]+", path, re.ASCII):
            return "https://www.facebook.com/" + path
        if path == "watch" and re.fullmatch(r"[0-9]+", query.get("v", [""])[0]):
            return "https://www.facebook.com/watch/?v=" + query["v"][0]
    raise ValueError("Unsupported link")


def app(env, respond):
    headers = [("Cache-Control", "no-store"), ("Vary", "Origin"),
               ("X-Content-Type-Options", "nosniff")]

    def reply(status, data):
        respond(status, headers + [("Content-Type", "application/json")])
        return [json.dumps(data).encode()]

    if env["PATH_INFO"] == "/health":
        return reply("200 OK", {"ok": True})
    if env.get("HTTP_ORIGIN") != SITE or env["PATH_INFO"] != "/video":
        return reply("403 Forbidden", {"error": "Use the PDFWITHLOVE site."})
    headers.append(("Access-Control-Allow-Origin", SITE))
    if env["REQUEST_METHOD"] != "POST" or env.get("CONTENT_TYPE", "").split(";")[0] != "text/plain":
        return reply("400 Bad Request", {"error": "Invalid request."})
    try:
        length = int(env.get("CONTENT_LENGTH") or 0)
        if not 0 < length <= 4096:
            raise ValueError()
        body = json.loads(env["wsgi.input"].read(length))
        url = public_link(body["url"])
        if "format" in body and not re.fullmatch(r"[\w.-]+(?:\+[\w.-]+)?", body["format"], re.ASCII):
            raise ValueError()
    except (ValueError, KeyError, TypeError, AttributeError):
        return reply("400 Bad Request", {"error": "Use the original public video URL, not a profile or share redirect."})
    with LOCK:
        now = time.monotonic()
        REQUESTS[:] = [t for t in REQUESTS if now - t < 60]
        if len(REQUESTS) >= 24 or not SLOTS.acquire(blocking=False):
            return reply("429 Too Many Requests", {"error": "Busy. Please try again in a minute."})
        REQUESTS.append(now)
    log = HostedLog()
    try:
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            result = process(dict(body, url=url), folder=root, budget=MAX_BYTES, logger=log)
            if "format" not in body:
                return reply("200 OK", result)
            outputs = [p for p in root.iterdir() if p.suffix in (".mp4", ".webm") and p.is_file()]
            if len(outputs) != 1 or not 0 < outputs[0].stat().st_size <= MAX_BYTES:
                raise ValueError()
            file = outputs[0]
            respond("200 OK", headers + [("Content-Type", "video/" + file.suffix[1:]),
                                         ("Content-Length", str(file.stat().st_size))])
            # On Linux, exiting the temporary directory unlinks the file.
            # The open descriptor stays valid until the WSGI server finishes streaming it.
            return env["wsgi.file_wrapper"](file.open("rb"), 65536)
    except Exception as exc:
        print("Video request failed:", type(exc).__name__, file=sys.stderr, flush=True)
        provider = {"www.youtube.com": "YouTube", "www.instagram.com": "Instagram",
                    "www.facebook.com": "Facebook"}[urlsplit(url).hostname]
        if "http error 429" in log.seen:
            return reply("503 Service Unavailable", {"error": f"{provider} is limiting online requests. Try again later."})
        if log.seen.intersection({"http error 403", "sign in", "private video", "age-restricted"}):
            return reply("422 Unprocessable Entity", {"error": f"{provider} declined access to this video. We cannot offer an online download."})
        if "timed out" in log.seen:
            return reply("504 Gateway Timeout", {"error": f"{provider} did not respond in time. Try again later."})
        error = f"{provider} did not provide a downloadable video. Only unrestricted public clips are supported."
        if isinstance(exc, ValueError) and str(exc) in ("Choose a short public clip.", "Media exceeds the server limit."):
            error = "Choose a public clip up to 15 minutes and 128 MiB."
        if "format" in body:
            error = "That quality is unavailable. Check the link again or choose a smaller version."
        return reply("422 Unprocessable Entity", {"error": error})
    finally:
        SLOTS.release()

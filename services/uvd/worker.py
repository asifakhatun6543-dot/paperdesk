"""Per-job adaptation of universal-video-downloader@68d1daf (MIT, see ../Universal-Video-Downloader.LICENSE)."""
import json
import re
import resource
import shutil
import sys
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

MAX_BYTES = 256 * 1024 * 1024


def public_link(raw):
    if not isinstance(raw, str) or len(raw) > 2048:
        raise ValueError()
    u = urlsplit(raw)
    if u.scheme != "https" or not u.hostname or u.hostname != u.netloc.lower():
        raise ValueError()
    host = u.hostname.removeprefix("www.").removeprefix("m.").removeprefix("music.")
    path = u.path.strip("/")
    query = parse_qs(u.query)
    if host in ("youtube.com", "youtu.be", "youtube-nocookie.com"):
        if host == "youtu.be":
            key = path
        elif path == "watch":
            key = query.get("v", [""])[0]
        elif path.startswith(("shorts/", "embed/", "live/")) and path.count("/") == 1:
            key = path.split("/")[-1]
        else:
            raise ValueError()
        if re.fullmatch(r"[\w-]{11}", key, re.ASCII):
            return "https://www.youtube.com/watch?v=" + key
    if host == "instagram.com":
        post = re.fullmatch(r"(?:[\w.]+/)?(reels?|p|tv)/([\w-]+)", path, re.ASCII)
        if post:
            return f"https://www.instagram.com/{post[1].removesuffix('s')}/{post[2]}/"
    if host in ("facebook.com", "fb.com"):
        if re.fullmatch(r"(reel|[\w.]+/videos)/[0-9]+", path, re.ASCII):
            return "https://www.facebook.com/" + path
        if path == "watch" and re.fullmatch(r"[0-9]+", query.get("v", [""])[0]):
            return "https://www.facebook.com/watch/?v=" + query["v"][0]
    raise ValueError()


def restricted(info, *, incomplete=False):
    if ((info.get("age_limit") or 0) > 0 or info.get("availability") not in (None, "public")
            or info.get("is_live") or info.get("live_status") in ("is_live", "is_upcoming")
            or info.get("has_drm") or info.get("_type") in ("playlist", "multi_video")):
        return "Only unrestricted public clips are supported."


def formats_for(info):
    if restricted(info) or info.get("entries"):
        raise ValueError()
    valid = []
    for fmt in info.get("formats") or []:
        key = fmt.get("format_id", "")
        if (not re.fullmatch(r"[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}", key)
                or fmt.get("has_drm") or fmt.get("protocol") != "https"
                or not fmt.get("url", "").startswith("https://")):
            continue
        valid.append(SimpleNamespace(format_id=key, ext=fmt.get("ext"),
            resolution=str(fmt.get("height") or fmt.get("resolution") or ""),
            vcodec=fmt.get("vcodec"), acodec=fmt.get("acodec"), filesize=fmt.get("filesize")))
    audio = {f.ext: f for f in valid if f.vcodec == "none" and f.acodec not in ("none", None)}
    combine = shutil.which("ffmpeg")
    rows = {}
    for f in valid:
        if f.ext not in ("mp4", "webm") or f.vcodec in (None, "none"):
            continue
        match = re.fullmatch(r"(?:\d+x)?(\d{2,5})(?:p\d*)?", f.resolution or "")
        if not match:
            continue
        height = int(match[1])
        key, size, codec = f.format_id, f.filesize, f.acodec
        if codec in (None, "none"):
            track = audio.get("m4a" if f.ext == "mp4" else "webm")
            if not combine or not track:
                continue
            key += "+" + track.format_id
            codec = track.acodec
            size = size + track.filesize if size and track.filesize else None
        if size and size > MAX_BYTES:
            continue
        rows[height, f.ext] = dict(format_id=key, resolution=f"{height}p", ext=f.ext,
                                   vcodec=f.vcodec, acodec=codec, filesize=size)
    if not rows:
        raise ValueError()
    return [rows[key] for key in sorted(rows, reverse=True)]


def run(job):
    from yt_dlp import YoutubeDL

    url = public_link(job["url"])
    options = dict(quiet=True, no_warnings=True, age_limit=0, noplaylist=True,
                   allowed_extractors=["youtube", "instagram", "facebook", "facebook:reel"],
                   cachedir=False, restrictfilenames=True, overwrites=False,
                   match_filter=restricted, socket_timeout=12, retries=1, extractor_retries=1,
                   max_filesize=MAX_BYTES, noprogress=True, js_runtimes={"node": {}},
                   proxy="", outtmpl="clip.%(ext)s", fixup="never")
    with YoutubeDL(options) as ydl:
        info = ydl.extract_info(url, download=False)
        if not info:
            raise ValueError()
        formats = formats_for(info)
        if "format_id" not in job:
            return {"title": (info.get("title") or "Video")[:160], "formats": formats}

        # Revalidate the exact tracks on every request. The client cannot supply
        # a format selector expression, media URL, cookie or filesystem path.
        selected = next(row for row in formats if row["format_id"] == job["format_id"])
        ids = selected["format_id"].split("+")
        tracks = [next(f for f in info["formats"] if f["format_id"] == key) for key in ids]
        if any(f.get("has_drm") or f.get("protocol") != "https" for f in tracks):
            raise ValueError()
        info["formats"] = tracks
        for field in ("requested_formats", "requested_downloads", "url", "filepath", "_filename"):
            info.pop(field, None)
        ydl.params.update(format="bestvideo+bestaudio" if len(ids) == 2 else "best",
                          merge_output_format=selected["ext"])
        ydl.process_ie_result(info, download=True)
        path = Path("clip." + selected["ext"])
        if path.is_symlink() or not path.is_file() or not 0 < path.stat().st_size <= MAX_BYTES:
            raise ValueError()
        return {"file": path.name}


if __name__ == "__main__":
    resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_BYTES, MAX_BYTES))
    print(json.dumps(run(json.load(sys.stdin))))

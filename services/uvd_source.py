"""Adapted from manishmakwana94/universal-video-downloader@68d1daf
app/downloader/ytdlp_wrapper.py. See Universal-Video-Downloader.LICENSE.
Use the same public clip and quality checks on Render and paired desktops.
"""
import asyncio
from pathlib import Path

from uvd_sources import ExtractResult, FormatInfo, VideoSource
from video_helper import inspect_video, options, process, validate


def _format_from_info(f, choice):
    return FormatInfo(
        format_id=choice["id"],
        ext=f.get("ext"),
        resolution=f"{int(f['height'])}p",
        filesize=f.get("filesize"),
        vcodec=f.get("vcodec"),
        acodec="merged" if "+" in choice["id"] else f.get("acodec"),
    )


class YtDlpSource(VideoSource):
    def __init__(self, root, budget, logger):
        self.root = root
        self.budget = budget
        self.logger = logger

    async def extract(self, url):
        from yt_dlp import YoutubeDL

        def run():
            opts = options(self.root, self.budget, self.logger)
            with YoutubeDL(opts) as ydl:
                info, choices = inspect_video(ydl, validate(url), self.budget)
            by_id = {str(f.get("format_id")): f for f in info["formats"]}
            formats = [_format_from_info(by_id[item["id"].split("+")[0]], item)
                       for item in choices]
            return ExtractResult(str(info.get("title") or "Video")[:150], info.get("thumbnail"),
                                 info.get("duration"), formats, [])

        return await asyncio.to_thread(run)

    async def qualities(self, url):
        result = await self.extract(url)
        # Don't expose expiring media or thumbnail URLs to the client.
        return {"title": result.title, "formats": [
            {"id": f.format_id, "label": f"{f.resolution} · {f.ext.upper()}" +
             (" · silent" if f.acodec == "none" else "")} for f in result.formats]}

    async def download(self, url, output_path, format_id=None, progress_callback=None):
        root = Path(output_path)
        if root != self.root or not format_id:
            raise ValueError("Choose an available quality.")
        # Re-inspect immediately before downloading. No user-controlled path,
        # cookies, format expression, or third-party media URL is accepted.
        await asyncio.to_thread(process, {"url": url, "format": format_id},
                                folder=root, budget=self.budget, logger=self.logger)
        files = [p for p in root.iterdir() if p.suffix in (".mp4", ".webm")
                 and p.is_file() and not p.is_symlink()]
        if len(files) != 1 or not 0 < files[0].stat().st_size <= (self.budget or float("inf")):
            raise ValueError("Could not save the selected quality.")
        return str(files[0])

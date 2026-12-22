"""Browser port of Universal Video Downloader's format selection.
Adapted from manishmakwana94/universal-video-downloader@68d1daf
(app/downloader/sources.py, MIT). No network or file operations here.
"""
from dataclasses import dataclass, asdict
import json
import math
import re
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET


@dataclass
class FormatInfo:
    ext: str
    height: int
    bandwidth: int
    urls: list
    audio: list
    filesize: int = 0


def number(value):
    return int(value) if re.fullmatch(r"[0-9]{1,13}", str(value)) else 0


def resolve(base, part):
    if not isinstance(part, str) or not part.strip() or "\\" in part:
        raise ValueError()
    link = urljoin(base, part.strip())
    parsed = urlsplit(link)
    if parsed.scheme != "https" or parsed.netloc != urlsplit(base).netloc or parsed.username is not None:
        raise ValueError()
    return link


def duration(value):
    d = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?", value or "")
    return sum(float(x or 0)*m for x, m in zip(d.groups(), (3600, 60, 1))) if d else 0


def segment_urls(nodes, url, seconds):
    rep = nodes[-1]
    template = {}
    timeline = None
    for node in nodes:
        base = node.findtext("BaseURL")
        if base:
            url = resolve(url, base)
        spec = node.find("SegmentTemplate")
        if spec is not None:
            template.update(spec.attrib)
            if spec.find("SegmentTimeline") is not None:
                timeline = spec.find("SegmentTimeline")
    if not template:
        if not rep.findtext("BaseURL"):
            raise ValueError()
        return [url]

    def expand(pattern, index, ts):
        values = {"RepresentationID":rep.get("id",""), "Bandwidth":rep.get("bandwidth",""),
                  "Number":str(index), "Time":str(ts)}
        def render(match):
            return values[match[1]].zfill(int(match[2] or 0))
        path = re.sub(r"\$(RepresentationID|Bandwidth|Number|Time)(?:%0(\d{1,2})d)?\$", render, pattern)
        if "$" in path:
            raise ValueError()
        return resolve(url, path)

    points = []
    if timeline is not None:
        ts = 0
        for seg in timeline.findall("S"):
            ts = int(seg.get("t",ts))
            count = int(seg.get("r", "0")) + 1
            step = number(seg.get("d"))
            if not step or not 1 <= count <= 4096-len(points):
                raise ValueError()
            points.extend(range(ts,ts+count*step,step))
            ts += count*step
    else:
        step = number(template.get("duration"))
        count = math.ceil(seconds * number(template.get("timescale","1")) / step) if step else 0
        if not 1 <= count <= 4096:
            raise ValueError()
        points = range(0,count*step,step)
    if not points:
        raise ValueError()
    start = number(template.get("startNumber","1"))
    return [expand(template["initialization"],start,0)] + [
        expand(template["media"], start+i, t) for i,t in enumerate(points)]


def dash(source, base):
    if re.search(r"<!DOCTYPE|<!ENTITY",source,re.I):
        raise ValueError()
    root = ET.fromstring(source)
    for node in root.iter():
        node.tag = node.tag.rsplit("}",1)[-1]
        if node.tag in ("ContentProtection","SegmentList","EventStream"):
            raise ValueError()
    if root.tag != "MPD" or root.get("type","static") != "static" or len(root.findall("Period")) != 1:
        raise ValueError()
    period = root.find("Period")
    seconds = duration(period.get("duration") or root.get("mediaPresentationDuration"))
    videos, audio = [], {}
    audio_expected = False
    total = 0
    for group in period.findall("AdaptationSet"):
        for rep in group.findall("Representation"):
            attr = {**group.attrib, **rep.attrib}
            mime = attr.get("mimeType","")
            audio_expected |= mime.startswith("audio/") or attr.get("contentType") == "audio"
            if mime not in ("audio/mp4","audio/webm","video/mp4","video/webm"):
                continue
            kind,ext = mime.split("/")
            files = segment_urls([root, period, group, rep],base,seconds)
            total += len(files)
            if total > 32768:
                raise ValueError()
            rate = number(attr.get("bandwidth"))
            if kind == "audio":
                if ext not in audio or rate > audio[ext][0]:
                    audio[ext] = (rate,files)
            elif number(attr.get("height")):
                videos.append(FormatInfo(ext,number(attr["height"]),rate,files,[]))
    for item in videos:
        if item.ext in audio:
            item.audio = audio[item.ext][1]
    return [item for item in videos if item.audio or not audio_expected]


def public_files(data,base):
    # PeerTube exposes progressive renditions as files, alongside streaming-only playlists.
    if (data.get("isLive") or data.get("nsfw") or data.get("passwordProtected")
            or data.get("downloadEnabled") is False or data.get("privacy",{}).get("id") != 1):
        raise ValueError()
    items = []
    for f in data.get("files",[]):
        height = number(f.get("resolution",{}).get("id"))
        link = f.get("fileUrl") or f.get("fileDownloadUrl")
        if not link or not height or f.get("hasVideo") is False:
            continue
        ext = urlsplit(link).path.rsplit(".",1)[-1].lower()
        if ext in ("mp4","webm"):
            items.append(FormatInfo(ext,height,0,[resolve(base,link)],[],number(f.get("size"))))
    return items


def extract(raw,base,kind):
    try:
        if kind == "dash":
            title = urlsplit(base).hostname
            items = dash(raw,base)
        else:
            data = json.loads(raw)
            title = str(data.get("name","Video"))
            items = public_files(data,base)
        items.sort(key=lambda f:(f.height,f.bandwidth,f.ext=="mp4",f.filesize), reverse=True)
        if not items:
            raise ValueError()
        return json.dumps({"title":title[:160],"formats":[asdict(f) for f in items]})
    except (AttributeError,KeyError,IndexError,ValueError,TypeError,ET.ParseError,OverflowError,RecursionError):
        return "{}"

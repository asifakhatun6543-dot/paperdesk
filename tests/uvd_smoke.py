"""Offline integration tests with real yt-dlp processing and generated media."""
from pathlib import Path
import io
import os
import subprocess
import sys
import tempfile
from unittest.mock import patch
from fastapi.testclient import TestClient
from yt_dlp import YoutubeDL
from yt_dlp.networking import Response

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / "services" / "uvd"))
import bridge
import worker

media = {"144": (root / "dist/samples/demo.webm").read_bytes()}
post = "https://youtu.be/abcdefghijk"
for bad in ["https://localhost/", "https://youtube.com.evil/watch?v=abcdefghijk",
            "http://youtu.be/abcdefghijk", "https://user@youtu.be/abcdefghijk",
            "https://youtu.be:8080/abcdefghijk", "https://169.254.169.254/"]:
    try:
        worker.public_link(bad)
    except ValueError:
        continue
    raise AssertionError(bad)
assert worker.public_link(post+"?si=foo") == "https://www.youtube.com/watch?v=abcdefghijk"
assert worker.public_link("https://www.instagram.com/reels/xyz/") == "https://www.instagram.com/reel/xyz/"
assert worker.public_link("https://facebook.com/reel/1234") == "https://www.facebook.com/reel/1234"
for entry in ({"age_limit": 18}, {"availability":"private"}, {"has_drm":True}, {"is_live":True}):
    assert worker.restricted(entry)

def fixture(self, url, download):
    assert not download
    assert "Youtube" in self._ies
    tracks = [("144", 144, "webm", "vp9", "opus"), ("137", 720, "mp4", "avc1", "none"),
              ("140", None, "m4a", "none", "aac"), ("200", 1080, "mp4", "avc1", "aac")]
    return self.process_ie_result(dict(id="test", title="Sample", extractor="youtube",
        extractor_key="Youtube", webpage_url=url, formats=[dict(
            format_id=key, height=h, ext=ext, vcodec=v, acodec=a, has_drm=key=="200",
            protocol="https", url="https://fixture.invalid/"+key+"."+ext)
            for key,h,ext,v,a in tracks]), download=False)

def open_sample(self, request):
    assert request.url.startswith("https://fixture.invalid/")
    content = media[Path(request.url).stem]
    return Response(io.BytesIO(content), url=request.url, headers={"Content-Length": str(len(content))})

async def offline(job, folder):
    old = os.getcwd()
    try:
        os.chdir(folder)
        return worker.run(job)
    except (StopIteration, ValueError):
        raise ValueError()
    finally:
        os.chdir(old)

with tempfile.TemporaryDirectory() as tmp:
    for key,src,args,ext in [("137","color=c=blue:s=1280x720:d=0.3",["-c:v","libx264"],"mp4"),
                             ("140","sine=frequency=500:duration=0.3",["-c:a","aac"],"m4a")]:
        target=Path(tmp)/(key+"."+ext)
        subprocess.run(["ffmpeg","-loglevel","error","-f","lavfi","-i",src,*args,target], check=True)
        media[key]=target.read_bytes()

with tempfile.TemporaryDirectory() as ledger, patch.dict(os.environ,STATE_DIRECTORY=ledger):
    assert bridge.reserve_transfer(200*1024**3)
    assert not bridge.reserve_transfer(1)
    assert post not in (Path(ledger) / "transfer.json").read_text()

with TestClient(bridge.api) as client, patch.object(bridge, "execute", offline):
    headers = {"Origin":bridge.SITE}
    data = {"url":post}
    assert client.get("/health").json()["ok"]
    assert client.post("/api/extract", json=data).status_code==403
    assert client.options("/api/extract", headers=headers).status_code==204
    assert client.get("/api/downloads",headers=headers).status_code==404
    assert client.post("/api/file",json=data,headers=headers).status_code==400
    assert client.post("/api/extract",json=dict(data,cookies="no"),headers=headers).status_code==400
    assert client.post("/api/extract",json={"url":"http://localhost/test"},headers=headers).status_code==400
    with patch.object(YoutubeDL,"extract_info",fixture),patch.object(YoutubeDL,"urlopen",open_sample):
        r=client.post("/api/extract",headers=headers,json=data)
        assert r.status_code==200,r.text
        assert [f["format_id"] for f in r.json()["formats"]]==["137+140","144"],r.text
        assert client.post("/api/file",headers=headers,json=dict(data,format_id="bad")).status_code==422
        with tempfile.TemporaryDirectory() as tmp, patch.object(tempfile, "tempdir", tmp):
            for key in ["144","137+140"]:
                res=client.post("/api/file",headers=headers,json=dict(data,format_id=key))
                assert res.status_code==200,res.status_code
                assert res.headers["cache-control"]=="no-store"
                if key=="144":
                    assert res.content==media[key]
                else:
                    probe=subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=codec_type","-of","csv=p=0","pipe:0"],input=res.content)
                    assert set(probe.split())=={b"video",b"audio"},probe
                assert not list(Path(tmp).iterdir())
        for _ in range(4):
            assert client.post("/api/extract",headers=headers,json=data).status_code==200
        assert client.post("/api/extract",headers=headers,json=data).status_code==429
print("Passed extraction, format revalidation, yt-dlp transfer, FFmpeg merge, cleanup and throttling.")

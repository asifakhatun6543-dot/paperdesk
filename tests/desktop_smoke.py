"""Run separately with the helper dependencies and httpx. No external media requests."""
from pathlib import Path
import io
import os
import sys
import tempfile
import time
from unittest.mock import patch
from zipfile import ZipFile
from fastapi.testclient import TestClient
from yt_dlp import YoutubeDL
from yt_dlp.networking import Response

root = Path(__file__).resolve().parent.parent
content = (root / "dist/samples/demo.webm").read_bytes()


def extract(self, url, download):
    return self.process_ie_result(dict(id="test", title="Sample", extractor="youtube",
        extractor_key="Youtube", webpage_url=url, formats=[dict(
            format_id="144", height=144, ext="webm", vcodec="vp9", acodec="opus",
            protocol="https", url="https://fixture.invalid/144.webm")]), download=download)


def open_sample(self, request):
    assert request.url == "https://fixture.invalid/144.webm"
    return Response(io.BytesIO(content), url=request.url, headers={"Content-Length": str(len(content))})


with tempfile.TemporaryDirectory() as folder:
    with ZipFile(root / "dist/PDFWITHLOVE-Local-Windows.zip") as archive:
        archive.extractall(folder)
    sys.path.insert(0, str(Path(folder) / "VideoDownloader"))
    os.environ["UVD_OUTPUT"] = str(Path(folder) / "downloads")
    import local
    with TestClient(local.local, base_url="http://127.0.0.1:8765") as client:
        assert local.pair_url in client.get("/").text
        headers = {"Origin": local.SITE, "X-PWL": local.secret}
        assert client.options("/video", headers={"Origin":local.SITE}).status_code == 204
        assert client.post("/video", headers={"Origin":local.SITE}).status_code == 403
        assert client.get("/api/downloads", headers=headers).status_code == 403
        assert client.post("/video", headers={**headers,"Origin":"https://example.org"}).status_code == 403
        assert client.post("/video", headers={**headers,"Host":"example.org"}).status_code == 403
        assert client.post("/video", headers=headers, json={"url":"file:///test"}).status_code == 400
        assert client.post("/video", headers=headers, json={"ping":True}).json()["ready"]
        data = {"url":"https://youtu.be/abcdefghijk"}
        with patch.object(YoutubeDL, "extract_info", extract), patch.object(YoutubeDL, "urlopen", open_sample):
            res = client.post("/video", headers=headers, json=data).json()
            assert res["formats"] == [{"id":"144", "label":"144p · WEBM"}], res
            assert client.post("/video", headers=headers, json=dict(data,format="720")).status_code == 422
            assert client.post("/video", headers=headers, json=dict(data,format="144")).json()["saved"]
            assert next(local.output.glob("*.webm")).read_bytes() == content
    os.chdir(root)
print("Pairing, origin, output and quality checks passed")

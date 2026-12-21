import io
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

DIST = Path(__file__).resolve().parent.parent / "dist"
sys.path.insert(0, str(DIST))
import video_helper as helper


def fmt(height, audio="opus"):
    return dict(format_id=str(height), height=height, ext="webm", vcodec="vp9",
                acodec=audio, protocol="https", url=f"https://fixture.invalid/{height}.webm")


class TestHelper(unittest.TestCase):
    def test_formats(self):
        info = {"formats": [fmt(144), fmt(720, "none"), dict(fmt(1080), has_drm=True),
                            dict(fmt(0), vcodec="none")]}
        self.assertEqual([x["id"] for x in helper.choices(info, True)], ["720+0", "144"])
        self.assertEqual([x["id"] for x in helper.choices(info, False)], ["144"])
        for restriction in [{"age_limit": 18}, {"availability": "private"}, {"has_drm": True},
                            {"is_live": True}, {"_type": "playlist"}]:
            with self.assertRaises(ValueError):
                helper.choices(dict(info, **restriction), True)

    def test_links(self):
        for host in ["www.youtube.com", "youtu.be", "instagram.com", "m.facebook.com"]:
            helper.validate("https://" + host + "/test")
        for url in ["http://youtube.com/x", "https://youtube.com.evil.invalid/v",
                    "https://127.0.0.1/x", "https://me@facebook.com/test"]:
            with self.assertRaises(ValueError):
                helper.validate(url)

    def test_local_download(self):
        # Substitute only platform metadata and HTTP bytes. Real yt-dlp selects
        # the requested variant and writes the synthetic WebM into a temp folder.
        from yt_dlp import YoutubeDL
        from yt_dlp.networking import Response
        content = (DIST / "samples" / "demo.webm").read_bytes()
        data = {"url": "https://youtu.be/abcdefghijk"}

        def extract(self, url, download):
            return self.process_ie_result(dict(id="test", title="Sample", extractor="youtube",
                                               extractor_key="Youtube", webpage_url=url,
                                               formats=[fmt(144), fmt(360)]), download=download)

        def open_sample(self, request):
            assert request.url == "https://fixture.invalid/144.webm", request.url
            return Response(io.BytesIO(content), url=request.url,
                            headers={"Content-Length": str(len(content))})

        with tempfile.TemporaryDirectory() as folder, patch.object(helper, "DEST", Path(folder)), \
                patch.object(YoutubeDL, "extract_info", extract), patch.object(YoutubeDL, "urlopen", open_sample):
            formats = helper.process(data)["formats"]
            self.assertEqual([f["id"] for f in formats], ["360", "144"])
            with self.assertRaises(ValueError):
                helper.process(dict(data, format="1080"))
            self.assertTrue(helper.process(dict(data, format="144"))["saved"])
            output, = Path(folder).glob("*.webm")
            self.assertEqual(output.read_bytes(), content)


if __name__ == "__main__":
    unittest.main()

"""Rebuild from the previously prepared UVD Windows release folder or unpacked site ZIP."""
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
base = Path(sys.argv[1])
entries = {name: (base / name).read_bytes() for name in
           ("Start.cmd", "main.py", "requirements.txt", "Readme.txt", "LICENSE", "UI-Licenses.txt")}
for folder in ("app", "web"):
    for path in (base / folder).rglob("*"):
        if path.is_file() and path.suffix in (".py", ".js", ".css", ".svg", ".html", ".mp4"):
            entries[path.relative_to(base).as_posix()] = path.read_bytes()
for name in ("desktop.py", "media_server.py", "uvd_source.py", "uvd_sources.py"):
    entries["local.py" if name == "desktop.py" else name] = (root/"services"/name).read_bytes()
entries["video_helper.py"] = (root/"dist/video_helper.py").read_bytes()
entries["Readme.txt"] = entries["Readme.txt"].replace(
    b"The local app opens at http://127.0.0.1:8765/",
    b"Use the PDFWITHLOVE tab opened by Start.cmd.\r\n   Allow local network access for the helper if your browser asks.\r\n   For the standalone app or to reconnect open http://127.0.0.1:8765/\r\n   Never share your private pairing link.").replace(
    b"Downloads\\Universal Video Downloader", b"Downloads\\PDFWITHLOVE")
assert "web/sample.mp4" in entries and "app/downloader/ytdlp_wrapper.py" in entries
with ZipFile(root/"dist/PDFWITHLOVE-Local-Windows.zip", "w") as archive:
    for name, value in sorted(entries.items()):
        archive.writestr(ZipInfo("VideoDownloader/"+name), value, compress_type=ZIP_DEFLATED)

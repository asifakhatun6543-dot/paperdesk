# PDFWITHLOVE

A browser-based document workshop with 200 tools for PDFs, Word documents, presentations, spreadsheets, images, text, media, QR codes and development.

[Open PDFWITHLOVE](https://pdfwithlove.in/index.html)

## Run locally

The complete web app is in `dist/`, including fonts, OCR data, examples and browser libraries. No build step or LibreOffice installation is required.

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

On Windows you can use `py` in place of `python3`. Open [localhost port 8080](http://127.0.0.1:8080/) in a modern browser and choose **Try a sample**.

## Static hosting

For GitHub Pages, publish the root of the `main` branch. The root `index.html` loads the app from `./dist/`. Keep its markup in sync with `dist/index.html` and retain the root entry’s `<base href="./dist/">` tag.

Other hosts can serve `dist/` directly, including under a project subdirectory. Use HTTPS and serve JavaScript modules and WebAssembly with their proper MIME types.

## Update the interface

After editing the catalog, styles or JavaScript modules, run `node scripts/refresh-assets.mjs` and commit the updated references with your edits. This keeps older browser caches from mixing previous scripts with new markup. Run `node --test tests/*.test.mjs` to verify the catalog, activity history and asset references. Use Node.js 22 or newer for these development commands.

## Edit a file

Use **Open file** to open a PDF, DOCX, PPTX or XLSX file. Select text or a cell, edit it, then choose **Apply changes**. You can repeat this on the same item, use Undo and Redo, and download the latest copy before closing the tab. Processing happens in the browser.

Edited PDF pages are flattened. Complex layouts, fonts and graphics may change during conversions. Spreadsheet editing covers existing non-formula cells on the first sheet. Check the output before sharing it.

## Project files

- `dist/app.js` and `dist/catalog.json` provide navigation and the tool list.
- `dist/workshop.js` handles editor interaction and history.
- `dist/engine.js` and `dist/protect.js` process documents.
- `dist/assets/` contains bundled libraries, fonts and third-party license notices.
- `dist/samples/` contains example files.
- `pack.cjs` is the optional development script used to assemble a browser dependency bundle. The shipped app already contains its output.

## Media and utility tools

Open [Video downloader](https://pdfwithlove.in/?tool=video) to save an authorized direct MP4 or WebM file. Its host must permit cross-origin downloads. Smaller WebM copies use real-time browser recording. Keep the tab visible. Codec support varies by browser.

Choose **Online** to use Render or **Local** to keep social links on your own PC and the original platform. Local never switches to Render automatically. Download [PDFWITHLOVE-Local-Windows.zip](https://pdfwithlove.in/dist/PDFWITHLOVE-Local-Windows.zip), extract it, install 64-bit Python 3.12 and run Start.cmd. Allow the local connection in the new tab. Open http://127.0.0.1:8765/ on that computer to reconnect or use the standalone queue. Both modes require internet access for remote media.

The Windows app and shared video source adapt [Universal Video Downloader](https://github.com/manishmakwana94/universal-video-downloader/tree/68d1daf4a101715be68cab78e5cf8392a790b5ce) under its MIT license in services/Universal-Video-Downloader.LICENSE. The public endpoint only exposes quality lookup and one download at a time per request. Queue and settings stay in the standalone app. To rebuild the Windows ZIP, extract the previous ZIP to a clean temporary directory and run `python scripts/package-video.py /path/to/VideoDownloader` followed by `node scripts/refresh-assets.mjs`.

For public videos you are authorized to download from YouTube, Instagram or Facebook, the optional desktop helper runs locally. GitHub Pages serves the static files. Install Python 3.10 or newer, FFmpeg (including ffprobe) and Deno. From the repository root run

```sh
python -m pip install -U "yt-dlp[default]"
python dist/video_helper.py
```

Use the newly opened tab to check a link and choose a quality. The terminal also shows a local-only fallback page. Session links are private. Do not share them. Press Ctrl+C to stop. The helper binds to loopback and saves to Downloads/PDFWITHLOVE. It does not use account cookies. Platform access, available formats and rate limits vary.

Developer and QR tools load the libraries in `dist/assets` on demand. Their versions and licenses are in NOTICES.txt. The scanner reads local images without following the result. QR contents are readable by anyone who gets the image.

Run `node --test tests/*.test.mjs` and `python tests/test_video_helper.py` after installing yt-dlp. The helper test uses synthetic media without contacting a platform.

## Tool ratings and hosted video

The public count endpoint in `dist/feedback.js` serves all tool pages. A random per-tool browser identifier keeps repeated submissions from inflating counts. Clearing browser data or switching browsers creates a separate identity. The public API accepts a comment but returns counts only. `services/ratings.js` and `services/ratings.sql` show the handler and schema used for local tests. The deployed Worker also checks the tool against the published catalog.

The hosted video service runs on Render at https://pdfwithlove-video.onrender.com. The app checks public posts on demand. The service accepts only specific public video paths, drops tracking parameters, requires a PDFWITHLOVE origin and checks the requested quality against the provider response. The hosted limit is 15 minutes and 128 MiB. Private, age-restricted, live and protected media are excluded. If a provider does not supply downloadable formats, show its export option. Direct files and local resizing remain in the browser.

The service uses the Dockerfile under `services/` with the repository root as build context. Auto-deploy is off. After backend changes deploy the tested commit manually, check `/health` and verify format lookup and download separately. To disable hosted checks, clear `videoOrigin` in `dist/video.js`, update the privacy and guide text, and run `node scripts/refresh-assets.mjs`.

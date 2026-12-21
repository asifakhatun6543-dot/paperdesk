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

[Video downloader](https://pdfwithlove.in/?tool=video) runs in the visitor’s open tab. It reads direct MP4 and WebM files, the first supported video element or published VideoObject and Open Graph media metadata on a readable HTML page, or an unencrypted HLS recording with same-origin segments. HLS downloads preserve the original TS or fragmented MP4 container. Live, encrypted, separate audio tracks, byte ranges and discontinuities are unsupported. Smaller WebM copies of direct files use real-time browser recording.

The browser implementation in `dist/uvd.js` adapts the [Universal Video Downloader](https://github.com/manishmakwana94/universal-video-downloader/tree/68d1daf4a101715be68cab78e5cf8392a790b5ce) extract, format selection and download interface. See `services/Universal-Video-Downloader.LICENSE`. It uses browser fetch with no credentials or proxy. It does not run Python or yt-dlp. The host must allow cross-origin reads. Sites that require a login, use dynamic players or deny browser access may have no readable formats. Use official export for your uploads.

Developer and QR tools load the libraries in `dist/assets` on demand. Their versions and licenses are in NOTICES.txt. The scanner reads local images without following the result. QR contents are readable by anyone who gets the image.

Run `node --test tests/*.test.mjs` and `node scripts/refresh-assets.mjs --check` after changes.

## Tool ratings

The public count endpoint in `dist/feedback.js` serves all tool pages. A random per-tool browser identifier keeps repeated submissions from inflating counts. Clearing browser data or switching browsers creates a separate identity. The public API accepts a comment but returns counts only. `services/ratings.js` and `services/ratings.sql` show the handler and schema used for local tests. The deployed Worker also checks the tool against the published catalog.

# Paperdesk

A browser-based document workshop with 147 tools for PDFs, Word documents, presentations, spreadsheets, images and text.

[Open Paperdesk on GitHub Pages](https://asifakhatun6543-dot.github.io/paperdesk/)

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

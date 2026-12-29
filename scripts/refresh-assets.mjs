// Run after changing the UI. Update leaf modules first so their changes
// also invalidate the app entry in both versions of the HTML.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const file = path => new URL('../' + path, import.meta.url)
const read = path => readFileSync(file(path), 'utf8')
const check = process.argv.includes('--check')

function update(path, assets) {
  const before = read(path)
  let after = before
  for (const asset of assets) {
    const hash = createHash('sha256').update(readFileSync(file('dist/' + asset))).digest('hex').slice(0, 12)
    const pattern = new RegExp('\\./' + asset.replaceAll('.', '\\.') + '(?:\\?v=[0-9a-f]+)?(?=["\'])', 'g')
    if (!after.match(pattern)) throw new Error('Missing reference to ' + asset + ' in ' + path)
    after = after.replace(pattern, './' + asset + '?v=' + hash)
  }
  if (before === after) return
  if (check) throw new Error('Outdated asset references in ' + path + '. Run node scripts/refresh-assets.mjs')
  writeFileSync(file(path), after)
}

update('dist/media.js',['repair.js'])
update('dist/qr.js',['assets/qrcode-generator.js','assets/jsqr.js'])
update('dist/utilities.js',['assets/js-beautify.js','assets/papaparse.js','qr.js','media.js'])
update('dist/toolbox.js',['expression-worker.js','assets/syntax.js','assets/local-formats.js','media.js','assets/papaparse.js'])
await import('./catalog.mjs')
update('dist/library.js',['search-topics.js'])
update('dist/search-meta.js',['search-topics.js'])
update('dist/capture.js',['image-studio.js'])
update('dist/object-select.js',['image-studio.js','area-select.js','turns.js'])
update('dist/engine.js', ['object-select.js','format-bar.js','legacy-office.js','pdf-kit.js','word-runs.js','scanner.js','toolbox.js','utilities.js','targets.js','word-scan.js','scan.js','markup.js','webfiles.js'])
update('dist/print.js',['engine.js'])
update('dist/editor-panels.js',['delivery.js'])
update('dist/desktop-editor.js',['turns.js','page-actions.js','editor-panels.js','organize.js'])
update('dist/workshop.js', ['object-select.js','area-select.js','format-bar.js','page-cache.js','turns.js','desktop-editor.js','print.js','scan.js','markup.js','sign.js','engine.js'])
update('dist/footer.js', ['language.js','resources.js'])
update('dist/guide.js', ['categories.js','feedback.js','language.js','icons.js'])
update('dist/directory.js', ['feedback.js','language.js','icons.js','guide.js','catalog.json'])
update('dist/sign.html',['sign.js','polish.css','penfaces.css'])
update('dist/app.js', ['capture.js','delivery.js','pdf-review.js','assets/documents.js','penfaces.css','file-choice.js','repair.js','categories.js','scanner.js','overview.js','targets.js','search-meta.js','feedback.js','guide.js', 'language.js', 'engine.js', 'workshop.js', 'icons.js', 'library.js', 'catalog.json'])
for (const path of ['index.html', 'dist/index.html']) {
  update(path, ['guide.js','catalog.json','editor.css','overview.css','polish.css','footer.js','footer.css','style.css', 'design.css', 'appearance.css', 'app.js'])
}
// Refresh static pages only after fingerprinting all their dependencies.
await import('./generate-seo.mjs')

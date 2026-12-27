import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {comparisons} from '../dist/resources.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('Guides and comparisons include three illustrated steps and one direct action',()=>{
 const headlines=new Set()
 for(const page of ['guides',...comparisons.map(([slug])=>slug)]){
  const html=read(page+'/index.html')
  assert.match(html,/src="\/dist\/guides.js\?v=/)
  assert.match(html,/class="rwGo" href="(?:#tasks|\/[^"]+)"/)
  assert.match(html,/aria-label="Pause animation"/)
  for(const attr of ['step','frame']){
   assert.deepEqual([...html.matchAll(new RegExp('data-'+attr+'="(\\d)"','g'))].map(m=>m[1]),['0','1','2'])
  }
  headlines.add(html.match(/<h1>(.*?)<\/h1>/)[1])
 }
 assert.equal(headlines.size,5)
})
test('Keep document processing and signature fonts off the homepage critical path',()=>{
 for(const path of ['index.html','dist/index.html']){
  const html=read(path)
  assert.doesNotMatch(html,/documents\.js|penfaces\.css|engine\.js/)
  assert.match(html,/rel="preload" href=".\/catalog.json\?v=\w+" as="fetch" crossorigin/)
 }
 assert.doesNotMatch(read('dist/polish.css'),/penfaces\.css/)
 assert.match(read('dist/sign.html'),/penfaces\.css/)
 assert.match(read('dist/app.js'),/await import\('\.\/engine\.js\?v=/)
 assert.doesNotMatch(read('tools/merge/index.html'),/classList.add\('pwlLoading'\)/)
})

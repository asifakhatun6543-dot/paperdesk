import test from 'node:test'
import assert from 'node:assert/strict'
import {htmlDocument} from '../dist/webfiles.js'
import {readFileSync} from 'node:fs'
test('HTML output is self-contained with a restrictive policy and all new pages are linked',()=>{
 assert.match(htmlDocument(''),/default-src 'none'/)
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const sitemap=read('sitemap.xml')
 for(const id of ['pdfhtml','htmlpdf','htmltext','htmlword','texthtml']){
  assert.ok(sitemap.includes('/tools/'+id+'/'))
  assert.ok(read('tools/'+id+'/index.html').includes('name="tool" value="'+id+'"'))
 }
})

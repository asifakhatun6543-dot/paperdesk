import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chapters,chapterByTool} from '../scripts/guides.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const {tools}=JSON.parse(read('dist/catalog.json'))

test('Guides have working topic links, tool destinations and a sitemap entry',()=>{
 const html=read('guides/index.html')
 assert.match(html,/<link rel="canonical" href="https:\/\/pdfwithlove.in\/guides\/">/)
 assert.ok(read('sitemap.xml').includes('<loc>https://pdfwithlove.in/guides/</loc>'))
 assert.ok(read('index.html').includes('href="/guides/"'))
 for(const [slug] of chapters){
  assert.ok(html.includes('href="#'+slug+'"'))
  assert.ok(html.includes('<section id="'+slug+'" class="guideCard">'))
 }
 for(const [id,chapter] of chapterByTool){
  assert.ok(html.includes('href="/tools/'+id+'/"'))
  assert.ok(read('tools/'+id+'/index.html').includes('href="/guides/#'+chapter.slug+'"'))
 }
 for(const {id,title} of tools){
  const page=read('tools/'+id+'/index.html')
  const data=JSON.parse(page.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
  assert.equal(data['@type'],'BreadcrumbList')
  assert.equal(data.itemListElement.at(-1).item,'https://pdfwithlove.in/tools/'+id+'/')
  assert.equal(data.itemListElement.at(-1).name,title)
 }
})

test('Footer offers eight groups of ten distinct catalog tools',()=>{
 const footer=read('dist/footer.js')
 const groups=footer.split('const groups=[')[1].split('\n]')[0].trim().split('\n')
 assert.equal(groups.length,8)
 const known=new Set(tools.map(t=>t.id)),seen=new Set()
 for(const g of groups){
  const links=[...g.matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1])
  assert.equal(links.length,10)
  for(const id of links){
   assert.ok(known.has(id)&&!seen.has(id),id)
   seen.add(id)
  }
 }
})

test('A page shares one OCR worker and retries only weak or sparse results',async()=>{
 let workers=0,stopped=0,confidence=90
 const modes=[]
 const words=[10,40,70].map((x,i)=>({text:'item'+i,bbox:{x0:x,y0:5,x1:x+14,y1:14}}))
 const worker={
  setParameters:async p=>modes.push(p.tessedit_pageseg_mode),
  recognize:async()=>({data:{confidence,blocks:[{paragraphs:[{lines:[{words}]}]}]}}),
  terminate:()=>stopped++
 }
 globalThis.Tesseract={createWorker:async()=>{workers++;return worker}}
 globalThis.window={PDFLib:{},Tesseract}
 globalThis.document={createElement:()=>({getContext:()=>({
  drawImage(){},fillRect(){},putImageData(){},
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})
 })})}
 const {pageScanner}=await import('../dist/engine.js')
 const signal=new AbortController(),scan=pageScanner(signal.signal)
 const source={width:32,height:16}
 await scan.read(source)
 assert.deepEqual(modes,['3'])
 confidence=20
 await scan.read(source)
 assert.deepEqual(modes,['3','3','11'])
 assert.equal(workers,1)
 signal.abort()
 await assert.rejects(scan.read(source),{name:'AbortError'})
 scan.close()
 assert.equal(stopped,1)
})

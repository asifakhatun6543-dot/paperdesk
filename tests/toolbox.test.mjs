import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {extras,runTool} from '../dist/toolbox.js'
import {overview} from '../dist/overview.js'
const path=name=>new URL('../'+name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8')
const {tools}=JSON.parse(read('dist/catalog.json'))
const run=async(id,options={},files=[])=>runTool(extras.find(t=>t.id===id),files,options)
const result=async(...args)=>(await run(...args)).text()

test('new tools have a unique catalog entry, guide, action and valid controls',()=>{
 assert.deepEqual(extras,tools.filter(t=>t.toolbox))
 for(const t of extras){
  assert.ok(t.action&&t.details&&t.symbol&&t.title,t.id)
  assert.equal(t.fields.length,new Set(t.fields.map(f=>f.name)).size,t.id)
  for(const f of t.fields){
   if(f.kind==='select')assert.equal(f.value,f.options[0])
   if(f.kind==='number')assert.ok(f.value>=f.low&&f.value<=f.high,t.id)
  }
  assert.ok(read('sitemap.xml').includes('/tools/'+t.id+'/'))
  for(const f of t.samples)assert.ok(existsSync(path('dist/samples/'+f)),f)
 }
})
test('downloader removed and local video editing retained',()=>{
 for(const x of ['dist/video.js','dist/uvd.js','tools/video/index.html','dist/video-worker.js','dist/video_formats.py'])assert.equal(existsSync(path(x)),false)
 for(const x of ['dist/catalog.json','dist/guide.js','dist/footer.js','dist/app.js','sitemap.xml','tools/index.html'])assert.doesNotMatch(read(x),/video downloader|\/tools\/video\/|checkVideo\(|serverless-ou3r/i)
 for(const id of ['clip','mute','scalevideo','frame'])assert.ok(tools.find(t=>t.id===id).accept.includes('webm'))
})
test('home walkthrough uses the current count and working tool links',()=>{
 const markup=overview(tools.length,()=>'<svg/>')
 assert.match(markup,/What is PDFWITHLOVE\?/)
 assert.match(markup,/Why choose <span>PDFWITHLOVE\?/)
 assert.ok(markup.includes(String(tools.length)))
 assert.equal([...markup.matchAll(/class="walkStep(?: done)?"/g)].length,3)
 assert.match(markup,/aria-pressed="true" data-stage="2"/)
 assert.match(markup,/data-open="pdfedit"><span>Open PDF editor/)
 assert.match(markup,/From Word to a signed PDF, right in your browser/)
 assert.doesNotMatch(markup,/choiceGrid|compareBox/)
 for(const [,id] of markup.matchAll(/data-open="(.*?)"/g))assert.ok(tools.some(t=>t.id===id))
 const app=read('dist/app.js')
 assert.ok(app.indexOf('class="grid"')<app.indexOf('overview(catalog.length,ic)+contactPanel()'))
})
test('all text-only sample actions run and produce readable file data',async()=>{
 const browserOnly=new Set(['markdown-to-html','markdown-toc','html-to-markdown','markdown-formatter','yaml-json','json-yaml','yaml-formatter','meta-tag-previewer','html-minifier','svg-to-jsx','svg-to-png','svg-inspector','svg-optimizer','xml-formatter','regex-splitter','regex-match-extractor','regex-tester','toml-to-json','graphql-formatter','sql-formatter','browser-info','font-inspector','css-noise-generator'])
 let checks=0
 for(const t of extras.filter(t=>!t.accept.length&&!browserOnly.has(t.id)&&!['png','pdf','wav','html'].includes(t.out))){
  const file=await run(t.id)
  assert.ok(file.size>0,t.id)
  const text=await file.text()
  assert.doesNotMatch(text,/\[object Object\]|\bNaN\b/,t.id)
  if(t.out==='json')JSON.parse(text)
  checks++
 }
 assert.ok(checks>170)
})
test('dates, units and percentages handle edge cases',async()=>{
 assert.equal(await result('add-days',{a:'2024-02-28',n:'1'}),'2024-02-29')
 assert.equal(await result('week-number',{a:'2021-01-01'}),'2020-W53')
 assert.match(await result('temperature-converter',{amount:'32',from:'°F',to:'°C'}),/^0 °C/)
 assert.match(await result('bytes-converter',{amount:'1',from:'MiB',to:'bytes'}),/^1048576 bytes/)
 assert.match(await result('weighted-average',{source:'100, 0',weights:'3,1'}),/^75$/)
 await assert.rejects(run('percentage-change',{v0:0}))
 await assert.rejects(run('temperature-converter',{amount:-280}))
})
test('CSV, JSON and UTF-8 conversions preserve structure',async()=>{
 const source='Name,Notes\nAsha,"green, red"'
 assert.equal(await result('csv-to-tsv',{source}),'Name\tNotes\r\nAsha\tgreen, red')
 const nested={'a/b':{name:['অসম','Hello'],empty:[]}}
 const flat=await result('json-flatten',{source:JSON.stringify(nested)})
 assert.deepEqual(JSON.parse(await result('json-unflatten',{source:flat})),nested)
 await result('json-unflatten',{source:'{"/__proto__/polluted":true}'})
 assert.equal({}.polluted,undefined)
 for(const id of ['binary-converter','octal-converter','base32-encoder']){
  const original='অসম 🧡'
  const data=await result(id,{source:original})
  assert.equal(await result(id,{source:data,mode:'Decode'}),original)
 }
})
test('byte comparisons, subtitle offsets and audio headers',async()=>{
 const pair=[new File(['abc'],'a'),new File(['abz'],'b')]
 assert.match(await result('file-compare',{},pair),/offset 2/)
 assert.match(await result('srt-vtt-subtitle-shifter',{offset:'-1.25'}),/00:00:01,750 --> 00:00:02,950/)
 await assert.rejects(run('vtt-shifter',{offset:'-10'}))
 const audio=await run('tone-generator',{length:1})
 assert.equal(audio.size,44100*2+44)
 assert.equal(await audio.slice(0,4).text(),'RIFF')
})

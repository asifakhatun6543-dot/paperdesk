import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scanLines} from '../dist/scan.js'
import {clearPaper} from '../dist/capture.js'
globalThis.window=globalThis
await import('../dist/assets/documents.js')
const {joinURLRuns,drawMarks}=await import('../dist/engine.js')
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')

test('Long URLs survive OCR aspect filtering, but long horizontal rules do not',()=>{
 const text='https://example.org/forms/student/view?id='+'abc123'.repeat(11)
 const bbox={x0:23,y0:46,x1:1270,y1:63}
 const words=[{bbox,text,confidence:82},{bbox,text:'-----',confidence:77}]
 const hits=scanLines({blocks:[{paragraphs:[{lines:[{words}]}]}]})
 assert.deepEqual(hits,[{text,x:23,y:46,w:1247,h:17}])
})

test('A URL split into PDF text operations stays intact without consuming the next cell or row',()=>{
 const run=(text,x,w,n,baseline=36)=>({text,x,w,size:10,baseline,ops:[n]})
 const items=[run('https',20,24,0),run('://host/',44,40,1),run('key?x=7',84.5,37,2),
  run('Next',153,40,3),run('https://host',20,56,4,52),run('New row',76,50,5,66)]
 joinURLRuns(items)
 assert.equal(items.length,4)
 assert.equal(items[0].text,'https://host/key?x=7')
 assert.deepEqual(items[0].ops,[0,1,2])
 assert.equal(items[0].w,101.5)
 assert.equal(items[1].text,'Next')
})

test('A graphic replacement covers only its old rectangle and draws the selected pixels at the new location',()=>{
 const calls=[]
 const g={save(){},restore(){},fillRect(...a){calls.push(['cover',this.fillStyle,...a])},drawImage(im,...a){calls.push(['image',...a])}}
 drawMarks(g,[{kind:'patch',x:8,y:10,w:30,h:20,color:'#fafbfc'},
  {kind:'image',img:{width:120,height:80},x:80,y:100,w:30,h:20}])
 assert.deepEqual(calls,[['cover','#fafbfc',8,10,30,20],['image',80,100,30,20]])
})

test('Transparent signature PNG keeps colored ink and existing transparency',()=>{
 const data=new Uint8ClampedArray([250,250,250,255,18,66,210,255,0,0,0,0,205,205,205,255])
 clearPaper(data,230)
 assert.deepEqual([...data],[250,250,250,0,18,66,210,255,0,0,0,0,205,205,205,128])
})
test('Signature extraction is accessible through the catalog, directory and sitemap',()=>{
 const entry=JSON.parse(read('dist/catalog.json')).tools.find(t=>t.id==='extract-signature')
 for(const ext of ['pdf','docx','pptx','xlsx','png','jpg'])assert.ok(entry.accept.includes(ext))
 assert.equal(entry.out,'png')
 for(const path of ['tools/index.html','sitemap.xml','tools/extract-signature/index.html']){
  assert.ok(read(path).includes('/tools/extract-signature/'))
 }
})

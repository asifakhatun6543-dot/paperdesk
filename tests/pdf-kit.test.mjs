import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {visibleTools} from '../dist/library.js'
import {topics} from '../dist/search-topics.js'
import {searchMeta} from '../dist/search-meta.js'
import {subtitles,runPDF} from '../dist/pdf-kit.js'
import {legacyDoc,legacyPpt} from '../dist/legacy-office.js'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const {tools}=JSON.parse(read('dist/catalog.json'))
const byId=id=>tools.find(t=>t.id===id)

test('search phrases find their intended tools and content is visible on canonical pages',()=>{
 const sitemap=read('sitemap.xml')
 const phrases=new Set()
 for(const [id,topic] of Object.entries(topics)){
  const tool=byId(id),page=read('tools/'+id+'/index.html')
  assert.ok(page.includes(searchMeta(tool).question))
  assert.ok(sitemap.includes('/tools/'+id+'/'))
  for(const phrase of topic.keywords){
   assert.ok(visibleTools(tools,'Home',phrase,'Popular',new Set()).includes(tool),phrase)
   phrases.add(phrase)
  }
 }
 assert.ok(phrases.size>=109)
})
test('page layouts and old Office formats are available alongside existing inputs',()=>{
 assert.deepEqual(byId('nup').fields[0].options,['2','3','4','6','8'])
 assert.deepEqual(byId('docx2odt').accept,['docx','doc'])
 assert.deepEqual(byId('pptx2odp').accept,['pptx','ppt'])
 for(const parse of [legacyDoc,legacyPpt]){
  assert.throws(()=>parse(new Uint8Array(512)),/Unsupported/)
  assert.throws(()=>parse(Uint8Array.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1])),/Unsupported/)
 }
})
test('untimed captions use estimates but manual edits and real times survive export',()=>{
 assert.equal(subtitles('Hello\nWorld',3),'1\n00:00:00,000 --> 00:00:03,000\nHello\n\n2\n00:00:03,000 --> 00:00:06,000\nWorld\n')
 const timed='1\n00:00:09,100 --> 00:00:10,999\nTwo\nlines\n'
 assert.equal(subtitles(timed,6,true),timed)
 assert.throws(()=>subtitles('00:00:03,000 --> 00:00:01,000\nOops',2,true))
 assert.throws(()=>subtitles('no timestamp',2,true))
 assert.throws(()=>subtitles('00:00:01,000 --> 00:00:05,000',2,true))
})
test('email preview joins split runs, deduplicates and exports only reviewed lines',async()=>{
 const page={getTextContent:async()=>({items:['me+tag@','example.org','ME+Tag@example.org'].map((str,i)=>({str,transform:[1,0,0,1,i*10,0],width:10,height:10,hasEOL:i===1}))}),cleanup(){}}
 const api={readPDF:(_,fn)=>fn({numPages:1,getPage:()=>page}),pageList:()=>[0]}
 const job=(opts,action)=>runPDF(byId('pdf-email-extractor'),{name:'test.pdf'},opts,action,api)
 assert.equal((await job({},'review')).text,'ME+Tag@example.org')
 const file=await job({format:'CSV',reviewText:'one@example.org\n+two@example.org'})
 assert.equal(await file.text(),"Email\r\none@example.org\r\n'+two@example.org")
 await assert.rejects(job({reviewText:'one@example.org and unrelated text'}),/Check each address/)
})

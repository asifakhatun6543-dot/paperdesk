import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {tools}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)))
globalThis.document={documentElement:{},addEventListener(){},querySelectorAll(){return []},querySelector(){return null}}
const {guide}=await import('../dist/guide.js')
test('Each guide provides three steps, related destinations and FAQ',()=>{
 for(const t of tools){
  const html=guide(t,tools,String)
  assert.equal(html.match(/<article>/g).length,3)
  assert.equal(html.match(/<details>/g).length,4)
  const links=[...html.matchAll(/data-open="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(links).size,4)
  assert.ok(links.every(id=>id!==t.id&&tools.some(x=>x.id===id)))
 }
})

test('Directory and individual public pages cover every tool with icons and working launch links',()=>{
 const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
 const directory=read('tools/index.html')
 const cards=[...directory.matchAll(/class="markslot" data-icon="([^"]+)"/g)].map(m=>m[1])
 assert.deepEqual(cards.slice().sort(),tools.map(t=>t.id).sort())
 for(const t of tools){
  assert.ok(directory.includes('href="/tools/'+t.id+'/"'))
  const page=read('tools/'+t.id+'/index.html')
  assert.ok(page.includes('data-tool="'+t.id+'"'))
  assert.ok(page.includes('href="/?tool='+t.id+'"'))
  assert.ok(page.includes('data-icon="'+t.id+'"'))
  assert.ok(guide(t,tools,String,true).includes('href="/tools/'))
 }
})

test('All tools offer five stars, an optional message and contact before instructions',()=>{
 for(const t of tools)for(const standalone of [true,false]){
  const html=guide(t,tools,String,standalone)
  assert.equal(html.match(/type="radio" name="stars"/g).length,5)
  const parts=['Rate this tool','Leave a message','Need any more help?','Contact us','How it works']
  let previous=-1
  for(const text of parts){
   assert.ok(html.indexOf(text)>previous,t.id+' '+text)
   previous=html.indexOf(text)
  }
 }
})
test('Feedback link keeps message inside the draft and preserves special characters',async()=>{
 const {contactUrl}=await import('../dist/feedback.js')
 const url=new URL(contactUrl('Merge & split',4,'A & B? #1 + 2 = 3'))
 assert.match(url.searchParams.get('title')||url.searchParams.get('subject'),/Merge & split/)
 assert.equal(url.searchParams.get('body'),'Rating 4/5\n\nA & B? #1 + 2 = 3')
 assert.equal(url.hash,'')
 assert.equal(new URL(contactUrl('Compress',0)).searchParams.get('body'),'')
})

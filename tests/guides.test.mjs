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
  assert.ok(html.indexOf('class="gratitude"')>html.lastIndexOf('</details>'))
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
  assert.ok(page.includes('<form action="/" method="get"><input type="hidden" name="tool" value="'+t.id+'"><button class="action primary">'))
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
test('Rating submits in place with a shared count',async()=>{
 const {feedback,countText}=await import('../dist/feedback.js')
 const html=feedback('Merge PDF',String,'merge')
 assert.ok(html.indexOf('ratingCount')>html.indexOf('</fieldset>'))
 assert.ok(html.indexOf('>Cancel</button>')<html.indexOf('>Submit</button>'))
 assert.match(html,/type="submit" class="primary">Submit/)
 assert.doesNotMatch(html,/mailto:|email draft|github.com|366673/)
 assert.equal(countText(366673),'(366,673) ratings')
 assert.equal(countText(1),'(1) rating')
})

test('Support form receives the current tool, with private fields excluded from GitHub',async()=>{
 const {supportDraft,contactPanel}=await import('../dist/feedback.js')
 for(const tool of tools)assert.ok(guide(tool,tools,String,true).includes('/contact-us/?from='+tool.id))
 assert.match(contactPanel(),/Report a bug/)
 const report={name:'Private Visitor',email:'test@example.org',tool:'PDF editor',subject:'Report a bug',message:'Step 1 & step 2'}
 const draft=new URL(supportDraft(report))
 if(draft.protocol==='https:'){
  assert.equal(draft.hostname,'github.com')
  assert.equal(draft.searchParams.get('body'),report.message)
  assert.equal(draft.searchParams.get('title'),'Report a bug · PDF editor')
  assert.doesNotMatch(decodeURIComponent(draft.href),/Private Visitor|test@example.org/)
 }else{
  assert.equal(draft.protocol,'mailto:')
  assert.equal(draft.pathname,'pdfwithlove@gmail.com')
  assert.equal(draft.searchParams.get('subject'),'Report a bug · PDF editor')
  assert.ok(draft.searchParams.get('body').includes(report.message))
  assert.ok(draft.searchParams.get('body').includes(report.email))
 }
 assert.match(supportDraft(report,true),/test@example.org/)
})
test('Public search pages have distinct titles, descriptions, canonical URLs and PDFWITHLOVE branding',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const titles=new Set(),descriptions=new Set()
 for(const path of ['','tools/',...tools.map(t=>'tools/'+t.id+'/')]){
  const html=read(path+'index.html'),title=html.match(/<title>(.*?)<\/title>/)[1],desc=html.match(/<meta name="description" content="([^"]+)"/)[1]
  assert.match(title,/PDFWITHLOVE/)
  assert.doesNotMatch(title+desc,/Paperdesk|Loading your tools/i)
  assert.ok(html.includes('rel="canonical" href="https://pdfwithlove.in/'+path+'"'))
  assert.ok(html.includes('property="og:site_name" content="PDFWITHLOVE"'))
  assert.ok(!titles.has(title),title);titles.add(title)
  assert.ok(!descriptions.has(desc),desc);descriptions.add(desc)
 }
 assert.match(read('index.html'),/"@type":"WebSite","name":"PDFWITHLOVE"/)
})

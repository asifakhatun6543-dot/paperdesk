import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {visibleTools,createActivityLog,limit,features} from '../dist/library.js'
import {toolIcon} from '../dist/icons.js'

const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8')
const {tools,groups}=JSON.parse(read('dist/catalog.json'))
const ids=new Set(tools.map(t=>t.id))
const list=(g,q='',sort='Popular',stars=new Set())=>visibleTools(tools,g,q,sort,stars)

test('All tools includes the whole catalog and every editor in either order',()=>{
 assert.equal(ids.size,tools.length)
 assert.ok(ids.size>200)
 assert.ok(!ids.has('video'))
 for(const order of ['Popular','A–Z']){
  const all=list('All tools','',order)
  assert.equal(all.length,tools.length)
  assert.deepEqual(new Set(all.map(t=>t.id)),ids)
  for(const id of features) assert.equal(all.filter(t=>t.id===id).length,1)
  if(order==='A–Z')assert.deepEqual(all.map(t=>t.title),all.map(t=>t.title).sort((a,b)=>a.localeCompare(b)))
 }
 assert.equal(list('Home').length,12)
 assert.equal(groups.flatMap(g=>list(g)).length,tools.length)
 assert.deepEqual(list('Favorites','','Popular',new Set(['pdfedit'])).map(t=>t.id),['pdfedit'])
 assert.ok(list('All tools','word   PDF').some(t=>t.id==='docx2pdf'))
 assert.equal(list('All tools','   ').length,tools.length)
 for(const t of tools)assert.doesNotMatch(toolIcon(t,groups.indexOf(t.group),s=>s),/undefined|NaN/)
})

test('History stores only activity metadata, survives reload, pauses, removes and clears',()=>{
 let value=null
 const store={setItem(_,s){value=s},getItem(){return value}}
 const log=createActivityLog(ids,store)
 log.record('merge','open','private.pdf')
 log.record('not-a-tool','file')
 log.record('merge','private.pdf')
 assert.equal(log.events.length,1)
 assert.deepEqual(Object.keys(log.events[0]).sort(),['action','time','tool'])
 assert.ok(!value.includes('private.pdf'))
 log.record('docedit','edit')
 log.pause(true)
 const next=createActivityLog(ids,store)
 next.record('pdfedit','sample')
 assert.deepEqual(next.events.map(e=>e.action),['edit','open'])
 next.remove(0)
 assert.equal(next.events[0].tool,'merge')
 next.pause(false)
 for(let i=0;i<limit+3;i++)next.record('merge','create')
 assert.equal(next.events.length,limit)
 next.clear()
 assert.deepEqual(createActivityLog(ids,store).events,[])
})

test('Storage errors do not prevent tool use',()=>{
 const log=createActivityLog(ids,undefined)
 log.record('pdfedit','open')
 assert.equal(log.saved,false)
 assert.equal(log.events.length,1)
})
test('GitHub Pages and standalone markup stay in sync',()=>{
 assert.equal(read('index.html').replace('<base href="./dist/">\n',''),read('dist/index.html'))
})

test('Published module and style URLs match the current files',()=>{
 const script=fileURLToPath(new URL('../scripts/refresh-assets.mjs',import.meta.url))
 execFileSync(process.execPath,[script,'--check'])
})

test('Undo a history clear once, preserving newer activity and pause state',()=>{
 let value=null
 const store={setItem(_,s){value=s},getItem(){return value}}
 const log=createActivityLog(ids,store)
 log.record('pdfedit','open')
 const undo=log.clear()
 assert.equal(createActivityLog(ids,store).events.length,0)
 log.record('merge','file')
 log.pause(true)
 undo()
 undo()
 const reloaded=createActivityLog(ids,store)
 assert.deepEqual(reloaded.events.map(e=>e.tool),['merge','pdfedit'])
 assert.equal(reloaded.paused,true)
})

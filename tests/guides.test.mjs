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
  assert.equal(html.match(/<details>/g).length,3)
  const links=[...html.matchAll(/data-open="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(links).size,4)
  assert.ok(links.every(id=>id!==t.id&&tools.some(x=>x.id===id)))
 }
})

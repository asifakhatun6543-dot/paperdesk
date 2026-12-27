import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {repairPlan,fitRecording} from '../dist/repair.js'
import {choicesFor} from '../dist/file-choice.js'
const {tools}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)))

test('Single-file actions accept the chosen format and general tools handle unknown extensions',()=>{
 for(const ext of new Set(tools.flatMap(t=>t.accept).concat(['doc','ppt','xls','unknown']))){
  const {specific,general}=choicesFor({name:'report.'+ext.toUpperCase()},tools)
  assert.ok(general.some(t=>t.id==='file-inspector'))
  for(const t of specific)assert.ok(!t.folder&&t.accept.includes(ext))
  for(const t of general)assert.ok(!t.folder&&t.accept.includes('*'))
 }
 assert.equal(choicesFor({name:'image.jpg'},tools).specific[0].id,'photo-watermark-remover')
 assert.equal(choicesFor({name:'clip.webm'},tools).specific[0].id,'video-watermark-remover')
})
test('Repairs a mark on a gradient without altering pixels outside the selection, including alpha',()=>{
 const w=36,h=24,mask=new Uint8Array(w*h)
 for(let j=5;j<11;j++)mask.fill(1,j*w+9,j*w+23)
 const apply=repairPlan(mask,w,h)
 for(const n of [0,65,90]){
  const source=new Uint8ClampedArray(w*h*4)
  for(let i=0;i<mask.length;i++)source.set([i%w+n,Math.floor(i/w)+n,n,239],i*4)
  const data=source.slice()
  for(let i=0;i<mask.length;i++)if(mask[i])data.fill(0,i*4,i*4+4)
  apply(data)
  assert.deepEqual(data,source)
 }
})
test('Corner-touching selections borrow pixels from the remaining background',()=>{
 const mask=Uint8Array.of(1,1,0,1,1,0,0,0,0)
 const frame=new Uint8ClampedArray(36).fill(96)
 for(let i=0;i<9;i++)if(mask[i])frame.fill(0,i*4,i*4+4)
 repairPlan(mask,3,3)(frame)
 assert.ok(frame.every(x=>x===96))
 assert.throws(()=>repairPlan(mask.fill(1),3,3))
 assert.throws(()=>repairPlan(mask.fill(0),3,3))
})
test('Stalled Chrome WebM exports fit the source timeline without changing packet data',async()=>{
 const bytes=Buffer.from('1a45dfa31f43b67553ac81001549a966a02ad7b1830f4240448984450600004d80864368726f6d655741864368726f6d651f43b67500','hex')
 const blob=new Blob([bytes],{type:'video/webm'})
 const result=await fitRecording(blob,1.5)
 const data=Buffer.from(await result.arrayBuffer())
 assert.equal(result.type,blob.type)
 assert.ok(Math.abs(data.readUIntBE(21,3)*data.readFloatBE(27)/1e9-1.5)<0.00001)
 assert.deepEqual(data.subarray(24),bytes.subarray(24))
 assert.equal(await fitRecording(blob,2.2),blob)
 const other=new Blob(['other webm layout'])
 assert.equal(await fitRecording(other,1.5),other)
})

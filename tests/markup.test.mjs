import test from 'node:test'
import assert from 'node:assert/strict'
import {bounds,contains,shift,textHits,dateColor} from '../dist/markup.js'

test('Erase selects the nearest run on tap and handles reverse drags',()=>{
 const a={key:'0.0',x:10,baseline:30,size:10,w:120}
 const b={...a,key:'0.1',baseline:40}
 assert.deepEqual(textHits([a,b],45,31,45,31),[a])
 assert.deepEqual(textHits([a,b],88,42,14,26),[a,b])
 assert.deepEqual(textHits([a,b],0,0,1,1),[])
})
test('Rotated line hit area, clamp and endpoints follow the drag without changing undo data',()=>{
 const m={x:20,y:12,w:40,h:0,angle:90,points:[[20,12]],end:[60,12]}
 const n=shift(m,12,-25,100,100)
 assert.deepEqual(n.points,[[32,20]])
 assert.deepEqual(n.end,[72,20])
 assert.deepEqual(m.points,[[20,12]])
 assert.ok(contains(n,52,35,2))
 assert.ok(!contains(n,65,20,2))
})
test('Text moves with its baseline',()=>{
 const m={x:10,baseline:45,size:12,w:85}
 assert.equal(shift(m,50,5,100,100).baseline,50)
 assert.equal(bounds(shift(m,50,5,100,100)).x,15)
})
test('Date prefers nearby ink with adequate contrast',()=>{
 const items=[{x:0,y:0,w:10,h:10,color:'#000000'},{x:100,y:100,w:50,h:30,color:'#003377'}]
 assert.equal(dateColor(items,123,127),'#003377')
 assert.equal(dateColor(items,2,2,'#191919'),'#ffffff')
})

test('Date can recover green ink from a PDF with missing color information',async()=>{
 const {renderedInk}=await import('../dist/markup.js')
 const bg=[210,245,233,255],ink=[0,80,36,255]
 const sample=()=>renderedInk([...bg,...ink,...bg,...ink,...bg])
 assert.equal(dateColor([{x:0,y:0,w:20,h:10,color:'#202438'}],1,2,'#d2f5e9',sample),'#005024')
 assert.equal(renderedInk([...bg,...bg]),null)
})

test('Map joined and split PDF text without consuming neighboring words',async()=>{
 const {linkTextOps}=await import('../dist/markup.js')
 const runs=['Project overview','First','Last','Keep'].map(text=>({text,ops:[]}))
 const ops=['Project','over','view','First Last','Keep'].map((text,n)=>({n,text}))
 linkTextOps(runs,ops)
 assert.deepEqual(runs.map(r=>r.ops),[[0,1,2],[3],[3],[4]])
})
test('Skip unmatched, rotated and invisible PDF text',async()=>{
 const {linkTextOps}=await import('../dist/markup.js')
 const runs=['No match','Rotated','Hidden','Real'].map((text,i)=>({text,ops:[],unsupported:i===1}))
 linkTextOps(runs,[{n:2,text:'Rotated'},{n:3,text:'Hidden',invisible:true},{n:4,text:'Real'}])
 assert.deepEqual(runs.map(r=>r.ops),[[],[],[],[4]])
})
test('Blankout tightens to the full changed pixel bounds, ignoring the background',async()=>{
 const {inkBox}=await import('../dist/markup.js')
 const bg=new Uint8Array(4*5*4).fill(111),fg=bg.slice()
 fg[(1*5+1)*4]=100;fg[(2*5+3)*4+2]=222
 assert.deepEqual(inkBox(bg,fg,5,4),{x:1,y:1,w:3,h:2})
 assert.equal(inkBox(bg,bg,5,4),null)
})
test('Sticky text stays visible on dark and light notes',async()=>{
 const {noteInk}=await import('../dist/markup.js')
 assert.equal(noteInk('#110066'),'#ffffff')
 assert.equal(noteInk('#ffed97'),'#201f2d')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {localPoint,localRect,uprightSize} from '../dist/turns.js'
import {wordLines,wordChanges} from '../dist/word-runs.js'

for(const angle of [0,90,180,270]){
 test('Page '+angle+'° maps a zoomed cell and cursor back to document space',()=>{
  const zoom=1.75
  const page={left:-23,top:41,width:(angle%180?800:600)*zoom,height:(angle%180?600:800)*zoom}
  function screen(x,y){
   const [a,b]=({0:[x,y],90:[800-y,x],180:[600-x,800-y],270:[y,600-x]})[angle]
   return [page.left+zoom*a,page.top+zoom*b]
  }
  const [a,b]=screen(400,270),[c,d]=screen(518,287)
  assert.deepEqual(localPoint(a,b,page,angle),[400*zoom,270*zoom])
  assert.deepEqual(uprightSize(page,angle),[600*zoom,800*zoom])
  const rect={left:Math.min(a,c),right:Math.max(a,c),top:Math.min(b,d),bottom:Math.max(b,d)}
  assert.deepEqual(localRect(rect,page,angle,zoom),{x:400,y:270,w:118,h:17})
 })
}
const original=['Name',': ','A',' & ','B',' / ','2026','-','01'].map((text,i)=>({key:'0.0.'+i,text,line:'0:0',bold:i===0}))
const items=[...original,{key:'0.0.9',line:'0:1',text:'Next line'},{key:'0.1.0',line:'1:0',text:'Adjacent cell'}]
test('DOCX selection joins symbols and numbers but stops at breaks and cells',()=>{
 const lines=wordLines(items)
 assert.deepEqual(lines.map(x=>x.text),['Name: A & B / 2026-01','Next line','Adjacent cell'])
 assert.equal(lines[0].parts[0].bold,true)
 assert.equal(lines[0].parts[2].bold,false)
})
test('Changes and erasures distribute across Word runs exactly once, without touching neighboring cells',()=>{
 const lines=wordLines(items)
 for(const text of ['Name: A & C / 2026-01','Name: A & B / 2026-01 ✓','New','', 'Name: A & B / 2026-01','নাম / ০১','Name: 𝟙']){
  const result=wordChanges(lines,{'0.0.0':{text}})
  assert.equal(original.map(x=>result[x.key].text).join(''),text)
  assert.equal(result['0.1.0'],undefined)
  assert.equal(result['0.0.9'],undefined)
 }
 const change=wordChanges(lines,{'0.0.0':{text:'Name: A & C / 2026-01'}})
 assert.equal(change['0.0.4'].text,'C')
 assert.equal(change['0.0.6'].text,'2026')
})

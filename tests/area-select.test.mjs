import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fitArea,resizeArea,pickArea} from '../dist/area-select.js'

test('A blank selection stays on the page even at the corners',()=>{
 assert.deepEqual(fitArea({x:-55,y:90,w:100,h:30},150,100,20),{x:0,y:70,w:100,h:30})
 assert.deepEqual(fitArea({x:0,y:0,w:3,h:8},150,100,20),{x:0,y:0,w:20,h:20})
})
test('Each corner can move independently, keeping the opposite corner fixed',()=>{
 const box={x:40,y:40,w:80,h:50}
 for(const dir of ['nw','ne','se','sw']){
  const west=dir.endsWith('w'),north=dir.startsWith('n')
  const move=(dx,dy)=>resizeArea(box,dir,west?-dx:dx,north?-dy:dy,200,160,18)
  assert.deepEqual(move(10,5),{x:west?30:40,y:north?35:40,w:90,h:55})
  const small=move(-999,-999)
  assert.deepEqual([small.w,small.h],[18,18])
  const large=move(999,999)
  assert.equal(west?large.x:large.x+large.w,west?0:200)
  assert.equal(north?large.y:large.y+large.h,north?0:160)
 }
})
test('Select edits the clicked cell in a multi-cell area and ignores touching neighbours',()=>{
 const a={x:0,y:0,w:120,h:32},b={x:120,y:0,w:120,h:32}
 const box={x:4,y:4,w:225,h:30}
 assert.equal(pickArea([a,b],box,135,12),b)
 assert.equal(pickArea([a,b],box,35,12),a)
 assert.equal(pickArea([a,b],{...box,y:32},135,35),undefined)
})

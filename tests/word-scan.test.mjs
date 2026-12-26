import test from 'node:test'
import assert from 'node:assert/strict'
import {tableCells,cellLines,joinFragments} from '../dist/word-scan.js'
import {wordLineStyle} from '../dist/scan.js'

function page(w=340,h=190){
 const data=new Uint8ClampedArray(w*h*4).fill(255)
 function fill(x,y,width,height,gray=24){
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)data.fill(gray,4*(j*w+i),4*(j*w+i)+3)
 }
 function table(x,y,cols,rows,cw,ch,gray){
  for(let i=0;i<=cols;i++)fill(x+cw*i,y,1,ch*rows+1,gray)
  for(let i=0;i<=rows;i++)fill(x,y+ch*i,cw*cols+1,1,gray)
 }
 return {data,fill,table,cells:()=>tableCells(data,w,h)}
}

test('Small grey ruled tables are independent, even beside another grid',()=>{
 const p=page()
 p.table(5,10,2,2,55,24,204)
 p.table(140,10,3,4,62,29,180)
 p.table(5,90,2,2,49,20,194)
 const cells=p.cells()
 assert.equal(cells.length,20)
 assert.equal(new Set(cells.map(c=>c.id)).size,cells.length)
 for(const a of cells)for(const b of cells)if(a!==b){
  assert.ok(a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y)
 }
})
test('Missing internal divider is respected for a merged header only',()=>{
 const p=page()
 p.table(6,10,2,3,120,28)
 p.fill(126,11,1,27,255)
 const cells=p.cells()
 assert.equal(cells.length,5)
 assert.deepEqual(cells.map(c=>c.w),[239,119,119,119,119])
})
test('Cell ink covers fragmented numbers and keeps separate baselines',()=>{
 const p=page()
 p.table(5,10,2,2,105,32)
 for(const x of [7,14,21,41,48,55,114])p.fill(x,14,4,8)
 p.fill(8,27,72,10)
 const [a,b]=p.cells()
 assert.deepEqual(cellLines(p.data,340,a),[{x:7,y:14,w:52,h:8},{x:8,y:27,w:72,h:10}])
 assert.deepEqual(cellLines(p.data,340,b),[{x:114,y:14,w:4,h:8}])
})
test('Fragments rejoin in reading order with punctuation and genuine spaces',()=>{
 const pair=(a,b,gap)=>joinFragments([{x:20+gap,w:10,h:10,text:b},{x:0,w:20,h:10,text:a}])
 assert.equal(pair('Na','me',1),'Name')
 assert.equal(pair('123','456',3),'123456')
 assert.equal(pair('2026/','01',2),'2026/01')
 assert.equal(pair('98.75','%',2),'98.75%')
 assert.equal(pair('Two','words',4),'Two words')
})
test('The original line size and baseline survive short, long and repeated replacements',()=>{
 const line={size:10,baseline:22,x:15,scale:.95}
 const scan={size:7.5,layout:{width:200,lines:[line]},box:{x:.05,w:.45}}
 const g={measureText:s=>({width:s.length*6,actualBoundingBoxRight:s.length*6})}
 for(const text of ['A','A long replacement label','123456']){
  const style=wordLineStyle(g,{scan,size:7.5,font:'Georgia'},0,text)
  assert.equal(style.px,10)
  assert.equal(style.baseline,22)
  assert.ok(style.scale<=line.scale&&style.x+style.scale*text.length*6<=100)
  assert.match(g.font,/Georgia/)
 }
})
test('An added line fits into the cell without moving the original metrics',()=>{
 const line={size:13,baseline:31,x:15,scale:.9}
 const scan={size:10,layout:{width:100,height:100,lines:[line]},box:{x:.1,y:.2,w:.6,h:.16}}
 const g={measureText:()=>({width:24,actualBoundingBoxRight:24})}
 const rows=[0,1].map(i=>wordLineStyle(g,{scan},i,'row',2))
 assert.ok(rows[0].baseline>20&&rows[1].baseline<36)
 assert.ok(rows[1].baseline-rows[0].baseline>=rows[1].px)
 assert.equal(line.baseline,31)
})

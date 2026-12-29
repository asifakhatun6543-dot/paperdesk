import test from 'node:test'
import assert from 'node:assert/strict'
import {pageCache,hitBounds} from '../dist/page-cache.js'

function setup(){
 const state={models:new Map()}
 let renders=0
 const cache=pageCache(state,{
  readPDF:(_,work)=>work({}),
  pageModel:async(_,index)=>({index,w:100,h:100,items:[{key:'title-'+index}]}),
  pdfSurface:async()=>({width:100,height:100,id:++renders})
 },true,20000)
 return cache
}
test('Scroll and sidebar can share an in-flight render and its OCR model',async()=>{
 const cache=setup()
 const [first,second]=await Promise.all([cache.get(0,{}),cache.get(0,{})])
 assert.equal(first,second)
 first.model.items.push({key:'cell',scan:{cellId:12}})
 await cache.get(1,{})
 assert.equal(cache.peek(0,{}),first)
 await cache.get(2,{})
 assert.equal(cache.peek(1,{}),undefined)
 assert.equal(cache.peek(0,{}),first)
 await cache.get(2,{}) // make page 2 more recent than page 0
 await cache.get(1,{})
 assert.equal(cache.peek(0,{}),undefined)
 const again=await cache.get(0,{})
 assert.equal(again.model,first.model)
 assert.notEqual(again.base,first.base)
 assert.equal(again.model.items[1].scan.cellId,12)
})
test('Text edits suppress the original run on the right page and undo restores it',async()=>{
 const cache=setup(),edits={'title-0':{text:'Edited'}}
 const first=await cache.get(0,{})
 assert.equal(cache.peek(0,edits),undefined)
 const edited=await cache.get(0,edits)
 assert.notEqual(edited.base,first.base)
 assert.equal(cache.peek(0,{}),undefined)
 assert.equal((await cache.get(0,{})).code,'')
 const second=await cache.get(1,{})
 assert.equal(second,cache.peek(1,edits))
})
test('Active page and preview use the same detected cell coordinates',()=>{
 const item={x:30,baseline:80,w:120,h:20,size:16,scan:{cellId:1}}
 assert.deepEqual(hitBounds(item,item),{x:30,y:60,w:120,h:20})
})

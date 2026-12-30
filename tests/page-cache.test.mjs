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

test('Opening a PDF prepares the first preview and text in one read',async()=>{
 let reads=0,models=0
 const cache=pageCache({models:new Map()},{
  readPDF:(_,work)=>{reads++;return work({})},
  pageModel:async()=>{models++;return {w:612,h:792,items:[]}},
  pdfSurface:async()=>({width:1377,height:1782})
 },true)
 const first=await cache.get(0,{})
 assert.equal(cache.peek(0,{}),first)
 assert.equal(await cache.get(0,{}),first)
 assert.equal(reads,1)
 assert.equal(models,1)
})
test('A long receipt stays within the canvas edge limit and retries a lost surface once',async()=>{
 const scales=[],model={w:500,h:20000,items:[]}
 const cache=pageCache({models:new Map([[0,model]])},{
  readPDF:(_,work)=>work({}),
  pdfSurface:async(_,m,changes,scale)=>{
   const lost=!scales.length
   scales.push(scale)
   return {width:m.w*scale,height:m.h*scale,getContext:()=>({isContextLost:()=>lost})}
  }
 },true)
 const first=await cache.get(0,{})
 assert.deepEqual(scales,[8192/20000,4096/20000])
 assert.equal(first.base.height,4096)
 assert.equal(first.model.h,20000)
 assert.equal(cache.peek(0,{}),first)
})
test('Failed renders never replace the preview with a cached empty canvas',async()=>{
 let attempts=0
 const cache=pageCache({models:new Map([[0,{w:500,h:500,items:[]}]])},{
  readPDF:(_,work)=>work({}),
  pdfSurface:async()=>{attempts++;throw Error('Could not render page')}
 },true)
 await assert.rejects(cache.get(0,{}),/Could not render page/)
 assert.equal(attempts,2)
 assert.equal(cache.peek(0,{}),undefined)
})

function fakeSurface(value){
 const data=Uint8ClampedArray.of(value,value,value,255)
 return {width:1,height:1,getContext:()=>({getImageData:()=>({data})})}
}
test('A silent white render with page content retries in a fresh software decoder',async()=>{
 const modes=[]
 const state={models:new Map()}
 const cache=pageCache(state,{
  readPDF:(_,work,password,safe=false)=>{modes.push(safe);return work({safe})},
  pageModel:async()=>({index:0,w:100,h:200,items:[],hasScanImage:true}),
  pdfSurface:async(doc,model,values,scale,software)=>{
   assert.equal(doc.safe,!!software)
   return fakeSurface(software?0:255)
  }
 },true)
 const page=await cache.get(0,{})
 assert.deepEqual(modes,[false,true])
 assert.equal(page.base.getContext().getImageData().data[0],0)
 assert.equal(cache.peek(0,{}),page)
 assert.equal(page.model,state.models.get(0))
})
test('Intentionally blank sheets and removed text remain blank',async()=>{
 let reads=0
 const cache=pageCache({models:new Map()},{
  readPDF:(_,work)=>{reads++;return work({})},
  pageModel:async(_,index)=>({index,w:100,h:200,items:index?[{key:'only'}]:[]}),
  pdfSurface:async()=>fakeSurface(255)
 },true)
 await cache.get(0,{})
 await cache.get(1,{only:{removed:true}})
 assert.equal(reads,2)
})
test('Manual reload keeps the same model and edit values, with rollback on failure',async()=>{
 let fail=false
 const edits={title:{text:'updated'}}
 const cache=pageCache({models:new Map()},{
  readPDF:(_,work)=>work({}),
  pageModel:async()=>({index:0,w:100,h:200,items:[{key:'title'}]}),
  pdfSurface:async(doc,model,values,scale,software)=>{
   assert.equal(values,edits)
   if(software&&fail)throw Error('decoder failed')
   return fakeSurface(0)
  }
 },true)
 const initial=await cache.get(0,edits)
 const replacement=await cache.reload(0,edits)
 assert.notEqual(initial.base,replacement.base)
 assert.equal(initial.model,replacement.model)
 fail=true
 await assert.rejects(cache.reload(0,edits),/decoder failed/)
 assert.equal(cache.peek(0,edits),replacement)
})

test('Background selection and a visible preview use one model without rasterizing every page',async()=>{
 const state={models:new Map()}
 let inspections=0,renders=0
 const cache=pageCache(state,{
  readPDF:(_,work)=>work({}),
  pageModel:async(_,index)=>{inspections++;return {index,w:100,h:100,items:[]}},
  pdfSurface:async()=>{renders++;return {width:100,height:100}}
 },true)
 const [model,visible]=await Promise.all([cache.inspect({},1),cache.get(1,{})])
 assert.equal(model,visible.model)
 assert.equal(inspections,1)
 model.items.push({key:'recognized',scan:{cellId:2}})
 assert.equal(cache.peek(1,{}).model.items[0].scan.cellId,2)
 await cache.inspect({},2)
 assert.equal(inspections,2)
 assert.equal(renders,1)
})
test('An unavailable page model can be retried independently of other pages',async()=>{
 let fail=true
 const cache=pageCache({models:new Map()},{
  pageModel:async(_,index)=>{
   if(index===1&&fail)throw Error('Page unavailable')
   return {index,items:[]}
  }
 },true)
 await assert.rejects(cache.inspect({},1),/unavailable/)
 assert.equal((await cache.inspect({},2)).index,2)
 fail=false
 assert.equal((await cache.inspect({},1)).index,1)
})

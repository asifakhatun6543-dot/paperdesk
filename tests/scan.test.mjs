import test from 'node:test'
import assert from 'node:assert/strict'
import {removeInk,scanLines,rectPixels} from '../dist/scan.js'

test('OCR yields individual reliable words and falls back to a line box',()=>{
 const bbox={x0:4,x1:30,y0:10,y1:20}
 const lines=[{words:[{text:' Annual ',bbox,confidence:90},{text:'noise',bbox,confidence:5},{text:'bad',bbox:{...bbox,x1:4}}]},{text:'report',bbox}]
 const words=scanLines({blocks:[{paragraphs:[{lines}]}]})
 assert.deepEqual(words,['Annual','report'].map(text=>({text,x:4,y:10,w:26,h:10})))
 assert.deepEqual(scanLines({}),[])
})
test('A scan selection scales from preview to export and clips at the image edge',()=>{
 const box={x:.25,y:.5,w:.25,h:.125}
 assert.deepEqual(rectPixels(box,400,160),{x:100,y:80,w:100,h:20})
 assert.deepEqual(rectPixels(box,800,320),{x:200,y:160,w:200,h:40})
 assert.deepEqual(rectPixels({...box,x:.875},400,160),{x:350,y:80,w:50,h:20})
})
test('Erasing ink restores solid and gradient backgrounds and preserves a nearby line',()=>{
 const w=29,h=18
 for(const background of [(x,y)=>[202,220,236,255],(x,y)=>[150+x*2,130+y,210,255]]){
  const data=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(y===7?[8,80,155,255]:background(x,y),(y*w+x)*4)
  const expected=data.slice()
  for(let y=3;y<14;y++)for(let x=6;x<22;x++)if(y!==7&&(x%5===1||y===3))data.set([17,24,38,255],(y*w+x)*4)
  assert.notDeepEqual(data,expected)
  removeInk(data,w,h,2)
  assert.deepEqual(data,expected)
 }
})
test('Black text on a transparent slide picture can be removed',()=>{
 const rgba=new Uint8ClampedArray(10*10*4)
 rgba[(4*10+4)*4+3]=255
 removeInk(rgba,10,10,2)
 assert.ok(rgba.every(v=>v===0))
})

test('Table borders do not bleed into text or erase light printed patterns',()=>{
 const w=92,h=27,buf=new Uint8ClampedArray(w*h*4).fill(255)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if((x+y)%7===1)buf.set([255,193,206,255],(y*w+x)*4)
  if(x===5||y===4||y===24)buf.set([5,5,5,255],(y*w+x)*4)
 }
 const before=buf.slice()
 for(let y=9;y<19;y++)for(let x=14;x<81;x+=6)buf.set([16,16,16,255],(y*w+x)*4)
 removeInk(buf,w,h,3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4
  if(x===5||y===4||y===24||x<10||x>85)assert.deepEqual(buf.slice(i,i+4),before.slice(i,i+4))
  else assert.ok(buf[i]>224)
 }
})
test('Table OCR removes continuous rules on the recognition copy',async()=>{
 const {prepareScan}=await import('../dist/scan.js')
 const w=100,h=100,pixels=new Uint8ClampedArray(4*w*h).fill(255)
 for(let i=0;i<100;i++){
  pixels.set([0,0,0,255],(i*w+10)*4)
  if(i<30)pixels.set([0,0,0,255],(i*w+50)*4)
 }
 const initial=pixels.slice()
 assert.equal(prepareScan(pixels,w,h),false)
 assert.deepEqual(pixels,initial)
 for(let x=0;x<w;x++)pixels.set([0,0,0,255],(75*w+x)*4)
 assert.equal(prepareScan(pixels,w,h),true)
 assert.equal(pixels[10*4],255)
 assert.equal(pixels[50*4],0)
})
test('Long labels fit their box with a uniform scale',async()=>{
 const {drawFitted}=await import('../dist/scan.js')
 let ratio
 const noop=()=>{}
 drawFitted({measureText:()=>({width:60,actualBoundingBoxAscent:10,actualBoundingBoxDescent:2}),save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop,translate:noop,scale:(x,y)=>ratio=[x,y],fillText:noop},'A long label',5,10,30,18)
 assert.deepEqual(ratio,[.5,.5])
})

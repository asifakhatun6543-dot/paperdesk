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

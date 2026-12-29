import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pdfPictures,inkRegion} from '../dist/object-select.js'

test('PDF image selection follows saved transforms, form offsets and viewport orientation',()=>{
 const codes={save:1,restore:2,transform:3,paintImageXObject:4,paintFormXObjectBegin:5,paintFormXObjectEnd:6}
 const math={transform:([a,b,c,d,e,f],[u,v,w,x,y,z])=>[a*u+c*v,b*u+d*v,a*w+c*x,b*w+d*x,a*y+c*z+e,b*y+d*z+f]}
 const list={fnArray:[1,3,4,2,5,3,4,6],argsArray:[[],[60,0,0,24,5,20],[],[],[[1,0,0,1,17,12]],[35,0,0,35,5,0],[],[]]}
 const view={transform:[1,0,0,-1,0,180],width:200,height:180}
 assert.deepEqual(pdfPictures(list,codes,math,view),[{x:5,y:136,w:60,h:24},{x:22,y:133,w:35,h:35}])
 assert.deepEqual(pdfPictures(list,codes,math,{...view,transform:[0,1,1,0,0,0]})[0],{x:20,y:5,w:24,h:60})
})
test('A barcode is one selection, excluding neighbouring marks and blank margins',()=>{
 const pixels=new Uint8ClampedArray(210*130*4).fill(255)
 const bar=(x,y,w,h)=>{
  for(let i=y;i<y+h;i++)for(let j=x;j<x+w;j++)pixels.fill(0,(i*210+j)*4,(i*210+j)*4+3)
 }
 for(let i=0;i<18;i++)bar(20+i*5,24,2,40)
 bar(152,45,24,12)
 assert.deepEqual(inkRegion(pixels,210,130,46,36),{x:18,y:22,w:91,h:44})
 assert.deepEqual(inkRegion(pixels,210,130,166,50),{x:150,y:43,w:28,h:16})
 assert.equal(inkRegion(pixels,210,130,188,125),undefined)
})
test('A disconnected square pattern stays grouped on a transparent background',()=>{
 const pixels=new Uint8ClampedArray(140*140*4)
 for(let x=15;x<65;x+=4)for(let y=10;y<60;y+=4){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)pixels[((y+j)*140+x+i)*4+3]=255
 }
 assert.deepEqual(inkRegion(pixels,140,140,44,33),{x:13,y:8,w:55,h:55})
})

import {selectionFrame,resizeArea,fitArea} from './area-select.js?v=6384af58e300'
import {localRect,localPoint,uprightSize,turnedCanvas} from './turns.js?v=17237e8e60a6'

// Read image placements in the same unrotated coordinate system as text.
export function pdfPictures(list,OPS,Util,view){
 const pictures=[],stack=[]
 let matrix=view.transform
 list.fnArray.forEach((op,i)=>{
  const a=list.argsArray[i]
  if(op===OPS.save||op===OPS.paintFormXObjectBegin){
   stack.push(matrix)
   if(op===OPS.paintFormXObjectBegin&&a?.[0])matrix=Util.transform(matrix,a[0])
  }else if(op===OPS.restore||op===OPS.paintFormXObjectEnd)matrix=stack.pop()||matrix
  else if(op===OPS.transform)matrix=Util.transform(matrix,a)
  else if([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageMaskXObject].includes(op)){
   const [a,b,c,d,e,f]=matrix
   const x=Math.max(0,e+Math.min(0,a)+Math.min(0,c)),y=Math.max(0,f+Math.min(0,b)+Math.min(0,d))
   const w=Math.min(view.width,e+Math.max(0,a)+Math.max(0,c))-x,h=Math.min(view.height,f+Math.max(0,b)+Math.max(0,d))-y
   if(w>2&&h>2)pictures.push({x,y,w,h})
  }
 })
 return pictures
}

// Find nearby ink, then grow across short gaps (e.g. the separate bars of a code).
// Bound the sample size and do this only on a tap, never while scrolling.
export function inkRegion(pixels,w,h,x,y){
 const mask=new Uint8Array(w*h)
 let seed=-1,best=Infinity
 for(let i=0;i<mask.length;i++){
  const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2]
  if(pixels[j+3]<64||(.299*r+.587*g+.114*b>174&&Math.max(r,g,b)-Math.min(r,g,b)<70))continue
  mask[i]=1
  const dist=(x-i%w)**2+(y-Math.floor(i/w))**2
  if(dist<best){best=dist;seed=i}
 }
 if(best>Math.max(10,Math.min(w,h)*.038)**2)return
 let l=seed%w,t=Math.floor(seed/w),r=l,b=t
 const gap=Math.max(3,Math.round(Math.min(w,h)/150))
 // Connect parallel strokes without joining a distant caption or the next row.
 for(let i=0;i<180;i++){
  const L=l,T=t,R=r,B=b
  const dx=Math.max(gap,Math.min(gap*3,Math.floor((B-T)*.12)))
  for(let u=Math.max(0,T-gap);u<=Math.min(h-1,B+gap);u++){
   const start=Math.max(0,L-dx),end=Math.min(w-1,R+dx)
   for(let v=start;v<=end;v++){
    if(u>=T&&u<=B&&v===L){v=R;continue}
    if(!mask[u*w+v])continue
    l=Math.min(l,v);r=Math.max(r,v);t=Math.min(t,u);b=Math.max(b,u)
   }
  }
  if(l===L&&r===R&&t===T&&b===B)break
 }
 if(r-l<3||b-t<3||(r-l)*(b-t)>w*h*.84)return
 return {x:Math.max(0,l-2),y:Math.max(0,t-2),w:Math.min(w,r+3)-Math.max(0,l-2),h:Math.min(h,b+3)-Math.max(0,t-2)}
}
const inside=(b,x,y)=>x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h
const overlaps=(a,b)=>a.x<b.x+b.w&&a.y<b.y+b.h&&a.x+a.w>b.x&&a.y+a.h>b.y
function bitmap(w,h){
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c
}
function findInk({node,box},x,y){
 const w=node.naturalWidth||node.width,h=node.naturalHeight||node.height
 if(!w||!h)return
 const scale=Math.min(1,1024/Math.max(w,h))
 const c=bitmap(w*scale,h*scale),g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(node,0,0,c.width,c.height)
 const sx=box.w/c.width,sy=box.h/c.height
 const a=inkRegion(g.getImageData(0,0,c.width,c.height).data,c.width,c.height,(x-box.x)/sx,(y-box.y)/sy)
 if(a)return {x:box.x+a.x*sx,y:box.y+a.y*sy,w:a.w*sx,h:a.h*sy}
}
export function graphicPicker({paper,pictures=[],root,notify,duplicate}){
 const zoom=+paper.dataset.zoom||1,angle=+paper.dataset.angle||0
 const rect=()=>paper.getBoundingClientRect()
 const geo=node=>localRect(node.getBoundingClientRect(),rect(),angle,zoom)
 const layers=()=>Array.from(paper.querySelectorAll('canvas,img')).filter(n=>n.offsetWidth&&n.offsetHeight).map(node=>({node,box:geo(node)}))
 const dimensions=()=>uprightSize(rect(),angle).map(n=>n/zoom)
 const pos=e=>localPoint(e.clientX,e.clientY,rect(),angle).map(n=>n/zoom)
 let frame,bar,box,controller
 function close(){
  controller?.abort();frame?.remove();bar?.remove();frame=bar=null
 }
 // Symbols in Office documents can be Unicode glyphs rather than pictures.
 function symbols(area){
  const result=[]
  for(const node of paper.querySelectorAll('span.piece')){
   if(!/[\p{S}\p{P}]/u.test(node.textContent)||!overlaps(geo(node),area))continue
   const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),range=document.createRange()
   for(let text=walker.nextNode();text;text=walker.nextNode()){
    for(const m of text.data.matchAll(/[\p{S}\p{P}]\uFE0F?/gu)){
     range.setStart(text,m.index);range.setEnd(text,m.index+m[0].length)
     const b=geo(range)
     if(overlaps(b,area))result.push({b,char:m[0],style:getComputedStyle(text.parentElement)})
    }
   }
  }
  return result
 }
 function detect(x,y,manual=false){
  const [W,H]=dimensions()
  const small=b=>b.w*b.h<W*H*.45&&b.w<W*.85
  const native=pictures.filter(b=>inside(b,x,y)).sort((a,b)=>a.w*a.h-b.w*b.h)[0]
  if(native&&small(native))return native
  for(const layer of layers().reverse()){
   if(!inside(layer.box,x,y))continue
   const image=layer.node.matches('.scanPicture>*,.sheetGraphic')
   if(layer.node.matches('.slideGraphic'))return layer.box
   if(image&&(small(layer.box)||layer.node.classList.contains('sheetGraphic')))return layer.box
   const hit=findInk(layer,x,y)
   if(hit)return hit
   if(image&&manual)return layer.box
  }
  if(manual){
   const symbol=symbols({x:x-2,y:y-2,w:4,h:4})[0]
   if(symbol)return symbol.b
  }
  return native&&manual?native:null
 }
 function snapshot(){
  const all=layers().filter(l=>overlaps(l.box,box))
  const scale=Math.min(5,Math.max(2,...all.map(l=>(l.node.naturalWidth||l.node.width)/l.box.w)),Math.sqrt(8000000/(box.w*box.h)),8192/Math.max(box.w,box.h))
  const c=bitmap(box.w*scale,box.h*scale),g=c.getContext('2d')
  g.scale(c.width/box.w,c.height/box.h);g.translate(-box.x,-box.y)
  for(const {node,box:b} of all){
   if(node.tagName==='IMG'&&!node.naturalWidth)throw Error('Wait for the image to load.')
   g.drawImage(node,b.x,b.y,b.w,b.h)
  }
  if(!paper.classList.contains('page-pdf')&&!all.some(l=>l.node.matches('.scanPicture>*,.sheetGraphic,.slideGraphic'))){
   for(const {char,b,style} of symbols(box)){
    g.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ')
    g.fillStyle=style.color;g.textBaseline='middle'
    g.fillText(char,b.x,b.y+b.h/2,b.w)
   }
  }
  const pixels=g.getImageData(0,0,c.width,c.height).data
  let visible=false
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]){visible=true;break}
  if(!visible)throw Error('Include a picture or symbol in the selection.')
  return c
 }
 function place(){
  if(!frame)return
  const b=frame.getBoundingClientRect(),surface=paper.closest('#surface').getBoundingClientRect()
  bar.hidden=b.bottom<surface.top||b.top>surface.bottom||b.right<surface.left||b.left>surface.right
  if(bar.hidden)return
  const h=bar.offsetHeight,w=bar.offsetWidth
  bar.style.left=Math.max(6,Math.min(innerWidth-w-6,(b.left+b.right-w)/2))+'px'
  bar.style.top=Math.max(surface.top+3,Math.min(surface.bottom-h-4,b.top-h-12>surface.top?b.top-h-12:b.bottom+12))+'px'
 }
 function draw(b){
  box=b
  Object.assign(frame.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'})
  place()
 }
 function open(b){
  if(!b)return false
  const [W,H]=dimensions()
  close()
  frame=selectionFrame(zoom);frame.className='graphicFrame'
  frame.tabIndex=0;frame.ariaLabel='Selected graphic. Drag to adjust the selection.'
  paper.append(frame)
  bar=document.createElement('div');bar.className='graphicTools';bar.role='toolbar';bar.ariaLabel='Graphic selection'
  bar.innerHTML='<button data-op="copy">Copy</button><button data-op="duplicate">Duplicate</button><button data-op="png">Save PNG</button><button data-op="close" aria-label="Close selection">×</button>'
  root.append(bar)
  controller=new AbortController()
  const signal=controller.signal
  window.addEventListener('scroll',place,{capture:true,passive:true,signal})
  window.addEventListener('resize',place,{passive:true,signal})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}},{capture:true,signal})
  document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target)&&!frame.contains(e.target))close()},{capture:true,signal})
  draw(fitArea(b,W,H,Math.min(16/zoom,W,H)))
  frame.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   e.preventDefault();e.stopPropagation()
   const dir=e.target.dataset.corner,[x,y]=pos(e),start=box
   frame.setPointerCapture(e.pointerId)
   frame.onpointermove=ev=>{
    const [u,v]=pos(ev)
    draw(dir?resizeArea(start,dir,u-x,v-y,W,H,Math.min(12/zoom,W,H)):fitArea({...start,x:start.x+u-x,y:start.y+v-y},W,H))
   }
   frame.onpointerup=frame.onpointercancel=ev=>{
    if(ev.type==='pointercancel')draw(start)
    frame.onpointermove=frame.onpointerup=frame.onpointercancel=null
   }
  }
  bar.onclick=async e=>{
   const op=e.target.dataset.op
   if(!op)return
   if(op==='close')return close()
   try{
    const c=snapshot()
    if(op==='duplicate'){const original=box;close();duplicate(c,original);return}
    // A duplicate lives in page space. A clipboard image or PNG leaves the page.
    const output=turnedCanvas(c,angle)
    const blob=new Promise((resolve,reject)=>output.toBlob(b=>b?resolve(b):reject(Error('Choose a smaller area.'))))
    if(op==='copy'){
     if(!window.ClipboardItem||!navigator.clipboard?.write)throw Error('Copy unavailable. Use Save PNG instead.')
     await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
     if(!signal.aborted){e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy',1500)}
    }else{
     const link=document.createElement('a'),url=URL.createObjectURL(await blob)
     link.href=url;link.download='selected-graphic.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
    }
   }catch(err){notify(err.name==='NotAllowedError'?'Clipboard blocked. Use Save PNG.':err.message,true)}
  }
  return true
 }
 return {open,close,pos,detect}
}

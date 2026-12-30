import {editImage,cloneImage,turn,copyPNG,png} from './image-studio.js?v=51e815185334'
import {selectionFrame,resizeArea,fitArea} from './area-select.js?v=4f915685f492'
import {localRect,localPoint,uprightSize,turnedCanvas} from './turns.js?v=1f50a4ff6433'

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
export function graphicPicker({paper,pictures=[],root,notify,duplicate,applyObject,gallery,marks=[]}){
 const zoom=+paper.dataset.zoom||1,angle=+paper.dataset.angle||0
 const rect=()=>paper.getBoundingClientRect()
 const geo=node=>localRect(node.getBoundingClientRect(),rect(),angle,zoom)
 const layers=()=>Array.from(paper.querySelectorAll('canvas,img')).filter(n=>n.offsetWidth&&n.offsetHeight).map(node=>({node,box:geo(node)}))
 const dimensions=()=>uprightSize(rect(),angle).map(n=>n/zoom)
 const pos=e=>localPoint(e.clientX,e.clientY,rect(),angle).map(n=>n/zoom)
 let frame,bar,box,controller,mask,dialog
 function close(){
  controller?.abort();mask?.remove();dialog?.close();dialog=null;frame?.remove();bar?.remove();frame=bar=null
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
  const mark=marks.findLast(m=>m.kind==='image'&&inside(m,x,y))
  if(mark)return {x:mark.x,y:mark.y,w:mark.w,h:mark.h,mark}
  for(const layer of layers().reverse()){
   if(!inside(layer.box,x,y))continue
   const image=layer.node.matches('.scanPicture>*,.sheetGraphic')
   if(layer.node.matches('.slideGraphic')&&small(layer.box))return layer.box
   // A scanned page is a container. Look for ink around the tap first.
   const placed=image?layer.box:native
   const hit=findInk(layer,x,y)
   if(placed&&small(placed)&&(!hit||hit.w*hit.h>placed.w*placed.h*.32))return placed
   if(hit&&small(hit))return hit
  }
  if(manual){
   const symbol=symbols({x:x-2,y:y-2,w:4,h:4})[0]
   if(symbol)return symbol.b
  }
  return native&&small(native)?native:null
 }
 function snapshot(){
  const all=layers().filter(l=>!l.node.closest('.graphicFrame')&&overlaps(l.box,box))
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
  const top=Math.max(surface.top+3,Math.min(surface.bottom-h-4,b.top-h-12>surface.top?b.top-h-12:b.bottom+12))
  bar.style.top=top+'px'
  const menu=bar.querySelector('.graphicMenu')
  const above=top>innerHeight-top-h
  menu.classList.toggle('above',above)
  menu.style.maxHeight=Math.max(42,(above?top:innerHeight-top-h)-14)+'px'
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
  const icons={
   move:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
   up:'M12 20V4M5 11l7-7 7 7',down:'M12 4v16M5 13l7 7 7-7',
   edit:'M10 20H4V4h16v6M4 16l5-5 4 4m0 6 1-4 6-6 3 3-6 6-4 1M15 8h.1',
   left:'M3 4v6h6M3 10a9 9 0 1 1 1 7',right:'M21 4v6h-6m6 0a9 9 0 1 0-1 7',
   delete:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
   copy:'M9 8h12v13H9zM5 16H3V3h12v2',duplicate:'M8 8h13v13H8zM5 16H3V3h12v2m0 6v7m-4-4h7',
   png:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',close:'M6 6l12 12M6 18 18 6'
  }
  const buttons={move:'Move',ok:'Apply object',up:'Move up',down:'Move down',edit:'Edit image',left:'Rotate left',right:'Rotate right',delete:'Delete object',copy:'Copy',duplicate:'Duplicate',png:'Download PNG',close:'Close toolbar'}
  const controls=Object.entries(buttons).map(([op,title])=>`<button type="button" data-op="${op}" title="${title}" aria-label="${title}">${op==='ok'?'OK':`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[op]}"/></svg>`}</button>`)
  bar.innerHTML=controls.slice(0,8).join('')+
   '<button type="button" data-op="more" title="More actions" aria-label="More actions" aria-expanded="false" aria-controls="graphicMore"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="10" cy="16" r="1.7"/></svg></button>'+
   '<div class="graphicMenu" id="graphicMore" role="group" aria-label="More actions" hidden>'+controls.slice(8).join('')+'</div>'
  const menu=bar.querySelector('.graphicMenu'),more=bar.querySelector('[data-op=more]')
  for(const b of menu.children)b.append(buttons[b.dataset.op])
  function expand(show){
   menu.hidden=!show
   more.setAttribute('aria-expanded',String(show))
   if(show)menu.firstElementChild.focus({preventScroll:true})
   else if(menu.contains(document.activeElement))more.focus({preventScroll:true})
  }
  bar.onfocusout=e=>{if(!bar.contains(e.relatedTarget))expand(false)}
  menu.onkeydown=e=>{
   if(!['ArrowDown','ArrowUp'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   const a=[...menu.children]
   a[(a.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+a.length)%a.length].focus()
  }
  root.append(bar)
  controller=new AbortController()
  const signal=controller.signal
  window.addEventListener('scroll',place,{capture:true,passive:true,signal})
  window.addEventListener('resize',place,{passive:true,signal})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog?.open){e.stopPropagation();if(menu.hidden)close();else expand(false)}},{capture:true,signal})
  document.addEventListener('pointerdown',e=>{if(!dialog?.open&&!bar.contains(e.target)&&!frame.contains(e.target))close()},{capture:true,signal})
  draw(fitArea(b,W,H,Math.min(4/zoom,W,H)))
  let original,graphic,preview,color='#ffffff'
  const source=()=>graphic||(b.mark?cloneImage(b.mark.img):snapshot())
  function begin(){
   if(graphic)return
   graphic=source()
   original={...box}
   // Sample a margin instead of assuming all paper is white.
   const sample=bitmap(1,1),ctx=sample.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,1,1)
   for(const {node,box:r} of layers()){
    const x=Math.max(0,box.x-1),y=box.y+box.h/2
    if(!inside(r,x,y))continue
    ctx.drawImage(node,(x-r.x)*(node.naturalWidth||node.width)/r.w,(y-r.y)*(node.naturalHeight||node.height)/r.h,1,1,0,0,1,1)
   }
   color='rgb('+Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3)).join(',')+')'
   mask=document.createElement('span')
   Object.assign(mask.style,{position:'absolute',zIndex:11,pointerEvents:'none',left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px',background:color})
   paper.append(mask)
   preview=bitmap(1,1);preview.className='graphicPreview';frame.prepend(preview);refresh()
  }
  function refresh(){
   preview.width=graphic.width;preview.height=graphic.height
   preview.getContext('2d').drawImage(graphic,0,0)
  }
  function change(img){
   const k=Math.min(box.w/img.width,box.h/img.height)
   graphic=img;refresh()
   draw(fitArea({x:box.x+(box.w-img.width*k)/2,y:box.y+(box.h-img.height*k)/2,w:img.width*k,h:img.height*k},W,H))
  }
  function finish(remove=false){
   if(remove&&!graphic)begin()
   if(graphic)applyObject({original,box,img:remove?null:graphic,mark:b.mark,color})
   close()
  }
  const moveButton=bar.querySelector('[data-op=move]')
  frame.onpointerdown=moveButton.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   e.preventDefault();e.stopPropagation()
   const dir=e.target.dataset.corner,[x,y]=pos(e),start=box,target=e.currentTarget
   target.setPointerCapture(e.pointerId)
   target.onpointermove=ev=>{
    const [u,v]=pos(ev)
    if(!dir&&Math.abs(u-x)+Math.abs(v-y)<1/zoom)return
    if(!dir)begin()
    draw(dir?resizeArea(start,dir,u-x,v-y,W,H,Math.min(6/zoom,W,H)):fitArea({...start,x:start.x+u-x,y:start.y+v-y},W,H))
   }
   target.onpointerup=target.onpointercancel=ev=>{
    if(ev.type==='pointercancel')draw(start)
    target.onpointermove=target.onpointerup=target.onpointercancel=null
   }
  }
  bar.onclick=async e=>{
   const op=e.target.closest('button')?.dataset.op
   if(!op)return
   try{
    if(op==='more')return expand(menu.hidden)
    expand(false)
    if(op==='close')return close()
    if(op==='ok')return finish()
    if(op==='delete')return finish(true)
    if(op==='move'){frame.focus({preventScroll:true});notify('Drag the selection or use the arrow keys.');return}
    if(op==='up'||op==='down')return nudge(0,op==='up'?-5:5)
    if(op==='left'||op==='right'){
     begin()
     const k=Math.min(1,W/box.h,H/box.w)
     draw(fitArea({x:box.x+(box.w-box.h*k)/2,y:box.y+(box.h-box.w*k)/2,w:box.h*k,h:box.w*k},W,H))
     graphic=turn(graphic,op==='left'?-90:90);refresh();return
    }
    if(op==='edit'){
     const c=source()
     dialog=editImage(c,gallery,im=>{if(!signal.aborted){begin();change(im);finish()}})
     return
    }
    const c=source()
    if(op==='duplicate'){close();duplicate(c,box);return}
    const output=turnedCanvas(c,angle)
    if(op==='copy'){
     await copyPNG(output)
     if(!signal.aborted)notify('Image copied.')
    }else{
     const link=document.createElement('a'),url=URL.createObjectURL(await png(output))
     link.href=url;link.download='selected-graphic.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
    }
   }catch(err){notify(err.name==='NotAllowedError'?'Clipboard blocked. Use Download PNG.':err.message,true)}
  }
  function nudge(dx,dy){
   begin()
   const r=angle*Math.PI/180
   draw(fitArea({...box,x:box.x+(dx*Math.cos(r)+dy*Math.sin(r))/zoom,y:box.y+(dy*Math.cos(r)-dx*Math.sin(r))/zoom},W,H))
  }
  frame.onkeydown=e=>{
   const key=e.key
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Delete'].includes(key))return
   e.preventDefault();e.stopPropagation()
   if(key==='Enter')return finish()
   if(key==='Delete')return finish(true)
   nudge((key==='ArrowRight')-(key==='ArrowLeft'),(key==='ArrowDown')-(key==='ArrowUp'))
  }
  return true
 }
 return {open,close,pos,detect}
}

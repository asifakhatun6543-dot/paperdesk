// Coordinates are in unrotated page units. Keep the handles at screen scale.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function selectionFrame(zoom){
 const frame=document.createElement('div')
 frame.id='selectionRing'
 frame.style.setProperty('--unit',1/zoom+'px')
 for(const dir of ['nw','ne','se','sw']){
  const knob=document.createElement('i')
  knob.dataset.corner=dir
  frame.append(knob)
 }
 return frame
}
export function fitArea(box,W,H,min=0){
 const w=clamp(box.w,min,W),h=clamp(box.h,min,H)
 return {x:clamp(box.x+(box.w-w)/2,0,W-w),y:clamp(box.y+(box.h-h)/2,0,H-h),w,h}
}
export function resizeArea(box,corner,dx,dy,W,H,min){
 const {x,y,w,h}=box
 const l=corner.endsWith('w')?clamp(x+dx,0,x+w-min):x
 const t=corner.startsWith('n')?clamp(y+dy,0,y+h-min):y
 const r=corner.endsWith('e')?clamp(x+w+dx,x+min,W):x+w
 const b=corner.startsWith('s')?clamp(y+h+dy,y+min,H):y+h
 return {x:l,y:t,w:r-l,h:b-t}
}
// Prefer the actual click when a rectangle spans adjacent cells. Otherwise
// use the closest intersecting text, without merging distinct cell values.
export function areaKeys(hits,box){
 const keys=new Set()
 for(const hit of hits){
  const overlapX=Math.min(box.x+box.w,hit.x+hit.w)-Math.max(box.x,hit.x)
  const overlapY=Math.min(box.y+box.h,hit.y+hit.h)-Math.max(box.y,hit.y)
  // A slight overshoot onto the adjacent row isn't a selection.
  if(overlapX>Math.min(hit.w,box.w)*.15&&overlapY>Math.min(hit.h,box.h)*.2)keys.add(hit.key)
 }
 return [...keys]
}
export function pickArea(hits,box,x,y){
 let best,score=Infinity
 for(const hit of hits){
  const l=Math.max(box.x,hit.x),t=Math.max(box.y,hit.y)
  const r=Math.min(box.x+box.w,hit.x+hit.w),b=Math.min(box.y+box.h,hit.y+hit.h)
  if(r<=l||b<=t)continue
  const d=Math.hypot(x-clamp(x,l,r),y-clamp(y,t,b))
  if(d<score){score=d;best=hit}
 }
 return best
}
export function areaSelect({paper,canvas,W,H,zoom,pos,at,open,complete}){
 const min=Math.min(W,H,25/zoom)
 let frame,box,busy=false,blank=false,armed=false
 function display(area){
  box=area
  Object.assign(frame.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'})
 }
 function resize(e){
  const corner=e.target.dataset.corner
  if(!corner||busy||!e.isPrimary||e.button!==0)return
  e.stopPropagation();e.preventDefault()
  const start=box,[x,y]=pos(e),handle=e.target
  handle.setPointerCapture(e.pointerId)
  handle.onpointermove=ev=>{
   const [u,v]=pos(ev)
   if(u!==x||v!==y)blank=false
   display(resizeArea(start,corner,u-x,v-y,W,H,min))
  }
  handle.onpointerup=handle.onpointercancel=ev=>{
   if(ev.type==='pointercancel')display(start)
   else handle.onpointermove(ev)
   handle.onpointermove=handle.onpointerup=handle.onpointercancel=null
  }
 }
 async function activate(e){
  if(busy||e.target!==frame)return
  e.preventDefault();e.stopPropagation()
  busy=true
  const click=e.type==='click'&&e.detail?pos(e):[box.x+box.w/2,box.y+box.h/2]
  try{await open(box,...click,frame,blank)}finally{busy=false}
 }
 canvas.onpointerdown=e=>{
  if(busy||!e.isPrimary||e.button!==0)return
  e.preventDefault()
  frame?.remove()
  const [x,y]=pos(e)
  canvas.setPointerCapture(e.pointerId)
  frame=selectionFrame(zoom)
  frame.className='pendingArea'
  frame.tabIndex=0;frame.setAttribute('role','button')
  frame.ariaLabel='Edit selected area'
  // Mobile browsers may retarget the original tap's click to this new node.
  // Open only when a fresh press began inside the frame, never on a handle.
  armed=false
  frame.onpointerdown=ev=>{
   armed=ev.target===frame&&ev.isPrimary&&ev.button===0
   resize(ev)
  }
  frame.onpointercancel=()=>{armed=false}
  frame.onclick=ev=>{
   if(armed||!ev.detail)activate(ev)
   armed=false
  }
  frame.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' ')activate(ev)}
  paper.append(frame)
  const target=at(x,y)
  const draw=ev=>{
   const [u,v]=pos(ev)
   const w=Math.abs(x-u),h=Math.abs(y-v)
   blank=w+h<4/zoom&&!target
   const area=w+h<4/zoom?target||{x:x-64/zoom,y:y-17/zoom,w:128/zoom,h:34/zoom}
    :{x:Math.min(x,u),y:Math.min(y,v),w,h}
   display(fitArea(area,W,H,min))
  }
  draw(e)
  canvas.onpointermove=draw
  canvas.onpointerup=canvas.onpointercancel=ev=>{
   if(ev.type==='pointercancel')frame.remove()
   else{
    draw(ev)
    const [u,v]=pos(ev)
    if(complete?.(box,x,y,Math.abs(x-u)+Math.abs(y-v)<4/zoom,target))frame.remove()
   }
   canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
  }
 }
}

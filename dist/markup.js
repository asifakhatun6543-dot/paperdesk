// Geometry uses document units. Only the on-screen handles use CSS pixels.
export function bounds(m){
 const x=m.x,y=m.baseline!=null?m.baseline-m.size*.94:m.y
 return {x,y,w:m.w||0,h:m.baseline!=null?m.size*1.2:m.h||0}
}
export function contains(m,x,y,pad=0){
 const b=bounds(m),a=(m.angle||0)*Math.PI/180
 const dx=x-b.x-b.w/2,dy=y-b.y-b.h/2
 return Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<=b.w/2+pad&&Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<=b.h/2+pad
}
export function shift(m,dx,dy,W,H){
 const b=bounds(m),a=(m.angle||0)*Math.PI/180
 const ex=(b.w*Math.abs(Math.cos(a))+b.h*Math.abs(Math.sin(a)))/2
 const ey=(b.h*Math.abs(Math.cos(a))+b.w*Math.abs(Math.sin(a)))/2
 const clamp=(p,r,l)=>r*2>l?l/2:Math.max(r,Math.min(l-r,p))
 const cx=b.x+b.w/2,cy=b.y+b.h/2
 dx=clamp(cx+dx,ex,W)-cx;dy=clamp(cy+dy,ey,H)-cy
 const n={...m,x:m.x+dx,y:b.y+dy}
 if(m.baseline!=null)n.baseline=m.baseline+dy
 if(m.points)n.points=m.points.map(([x,y])=>[x+dx,y+dy])
 if(m.end)n.end=[m.end[0]+dx,m.end[1]+dy]
 return n
}
export function textHits(items,x,y,X,Y){
 const left=Math.min(x,X),top=Math.min(y,Y),right=Math.max(x,X),bottom=Math.max(y,Y)
 if(Math.abs(X-x)+Math.abs(Y-y)<5)return items.filter(r=>contains(r,x,y,1))
  .sort((a,b)=>Math.abs(a.baseline-y-a.size*.35)-Math.abs(b.baseline-y-b.size*.35)).slice(0,1)
 return items.filter(m=>{
  const b=bounds(m)
  return b.x<right&&b.x+b.w>left&&b.y<bottom&&b.y+b.h>top
 })
}
// PDF text sometimes has no matching color operator. Sample the ink on the
// rendered page, excluding the most common color (the local background).
export function renderedInk(pixels){
 const counts=new Map()
 let bg=0,max=0
 for(let i=0;i<pixels.length;i+=4){
  const rgb=pixels[i]*65536+pixels[i+1]*256+pixels[i+2]
  const count=(counts.get(rgb)||0)+1
  counts.set(rgb,count)
  if(count>max){max=count;bg=rgb}
 }
 let best=null,score=0
 for(const [rgb,count] of counts){
  if(count<2)continue
  const d=[0,8,16].reduce((sum,n)=>sum+Math.abs(((rgb>>n)&255)-((bg>>n)&255)),0)
  if(d>score){best=rgb;score=d}
 }
 return score>60?'#'+best.toString(16).padStart(6,'0'):null
}
export function dateColor(items,x,y,background='#ffffff',sample){
 let distance=Infinity,best=null
 for(const t of items){
  if(!/^#[0-9a-f]{6}$/i.test(t.color))continue
  const d=Math.hypot(Math.max(t.x-x,0,x-t.x-t.w),Math.max(t.y-y,0,y-t.y-t.h))
  if(d<distance){distance=d;best=t}
 }
 const light=hex=>.299*parseInt(hex.slice(1,3),16)+.587*parseInt(hex.slice(3,5),16)+.114*parseInt(hex.slice(5,7),16)
 const bg=light(background)
 best=best&&(sample?.(best)||best.color)
 return best&&Math.abs(light(best)-bg)>75?best:bg<130?'#ffffff':'#171a23'
}

export function editorDialog(root,kind,done,initial=''){
 const leave=kind==='leave'
 const dialog=document.createElement('dialog')
 dialog.className='editorDialog'
 dialog.setAttribute('aria-labelledby','promptTitle')
 dialog.innerHTML=`<form method="dialog">
  <div class="promptHead"><h2 id="promptTitle">${leave?'Leave without downloading the latest changes?':kind==='sticky'?'Sticky note':'Watermark'}</h2><button type="button" aria-label="Close dialog" class="dismiss">×</button></div>
  ${leave?'<p>Your original file stays unchanged.</p>':'<label>Text<textarea required maxlength="140" rows="3" placeholder="Enter text"></textarea></label>'}
  <div class="promptActions"><button class="primary" value="yes">${leave?'Yes':initial?'Apply':'Add'}</button><button type="button" class="secondary">${leave?'No':'Cancel'}</button></div>
 </form>`
 const input=dialog.querySelector('textarea')
 const yes=dialog.querySelector('.primary')
 if(input){
  input.value=initial
  input.oninput=()=>yes.disabled=!input.value.trim()
  input.oninput()
 }
 for(const b of dialog.querySelectorAll('[type=button]'))b.onclick=()=>dialog.close()
 dialog.onclose=()=>{
  dialog.remove()
  if(dialog.returnValue==='yes')done(input?.value.trim())
 }
 root.append(dialog);dialog.showModal()
 ;(input||dialog.querySelector('.secondary')).focus()
}

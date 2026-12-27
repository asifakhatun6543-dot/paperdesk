// Marks are stored in source-relative coordinates so resizing the preview
// never shifts a repair on the exported image or individual video frames.
function markPath(ctx,mark,w,h){
 const points=mark.points
 const [x,y]=points[0], [u,v]=points.at(-1)
 if(mark.mode==='box'){
  ctx.fillRect(Math.min(x,u)*w,Math.min(y,v)*h,Math.max(1,Math.abs(x-u)*w),Math.max(1,Math.abs(y-v)*h))
  return
 }
 const width=Math.max(1,mark.width*Math.min(w,h))
 ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap='round'
 ctx.beginPath();ctx.arc(x*w,y*h,width/2,0,Math.PI*2);ctx.fill()
 ctx.beginPath()
 for(const [px,py] of points)ctx.lineTo(px*w,py*h)
 ctx.stroke()
}

// Trace four families of straight lines across the mask. Reuse this
// geometry for all frames, but sample colours from each new frame.
export function repairPlan(mask,w,h){
 const n=w*h
 let count=0
 for(let i=0;i<n;i++)if(mask[i])count++
 if(!count||count===n)throw Error('Select a smaller area and leave some background around it.')
 const channels=new Float32Array(5*n)
 const runs=[]
 for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
  const step=dy*w+dx
  function trace(x,y){
   let first=0,len=0,left=-1
   const end=right=>{if(len&&(left!==-1||right!==-1))runs.push([first,len,step,left,right,dx&&dy ? Math.SQRT1_2 : 1]);len=0}
   for(;x>=0&&x<w&&y<h;x+=dx,y+=dy){
    const i=x+y*w
    if(mask[i]){if(!len)first=i;len++}
    else{if(len)end(i);left=i}
   }
   end(-1)
  }
  if(dy)for(let x=0;x<w;x++)trace(x,0)
  if(dx)for(let y=dy;y<h;y++)trace(dx>0?0:w-1,y)
 }
 return data=>{
  channels.fill(0)
  for(const [first,len,step,left,right,factor] of runs){
   const single=left<0||right<0
   const a=(left<0?right:left)*4,b=(right<0?left:right)*4
   // Prefer short paths and similar endpoints to continue an edge
   // along its direction instead of smearing it across the selection.
   const diff=Math.abs(data[a]-data[b])+Math.abs(data[a+1]-data[b+1])+Math.abs(data[a+2]-data[b+2])
   const weight=factor*(single ? .20 : 1/(1+diff*diff/3600))
   for(let j=1;j<=len;j++){
    const k=(first+(j-1)*step)*5
    const r=len+1-j,t=j/(len+1)
    const q=weight/(single?(left<0?r*r:j*j):j*r)
    channels[k+4]+=q
    for(let c=0;c<4;c++)channels[k+c]+=(data[a+c]*(1-t)+data[b+c]*t)*q
   }
  }
  for(let i=0,k=0;i<n;i++,k+=5){
   const weight=channels[k+4]
   if(!weight)continue
   for(let c=0;c<4;c++)data[i*4+c]=Math.round(channels[k+c]/weight)
  }
 }
}

export function makeRepair(w,h,marks){
 if(!marks?.length)throw Error('Draw over the watermark first.')
 let x=w,y=h,r=0,b=0
 for(const mark of marks){
  const pad=4+(mark.mode==='box'?0:Math.ceil(mark.width*Math.min(w,h)/2))
  for(const [u,v] of mark.points){
   x=Math.min(x,Math.floor(u*w)-pad);y=Math.min(y,Math.floor(v*h)-pad)
   r=Math.max(r,Math.ceil(u*w)+pad);b=Math.max(b,Math.ceil(v*h)+pad)
  }
 }
 x=Math.max(0,x);y=Math.max(0,y)
 const width=Math.min(w,r)-x,height=Math.min(h,b)-y
 if(width*height>6000000)throw Error('Select a smaller region or repair one area at a time.')
 const layer=document.createElement('canvas')
 layer.width=width;layer.height=height
 const brush=layer.getContext('2d')
 brush.translate(-x,-y)
 for(const mark of marks)markPath(brush,mark,w,h)
 const alpha=brush.getImageData(0,0,width,height).data
 const mask=new Uint8Array(width*height)
 for(let i=0;i<mask.length;i++)mask[i]=alpha[i*4+3]>0
 layer.width=0
 const apply=repairPlan(mask,width,height)
 return ctx=>{
  const image=ctx.getImageData(x,y,width,height)
  apply(image.data)
  ctx.putImageData(image,x,y)
 }
}

export async function repairPhoto(file,options){
 const img=await createImageBitmap(file).catch(()=>{throw Error('Could not read this image. Choose a supported photo.')})
 const c=document.createElement('canvas')
 try{
  options.signal?.throwIfAborted()
  c.width=img.width;c.height=img.height
  const ctx=c.getContext('2d')
  ctx.drawImage(img,0,0)
  makeRepair(c.width,c.height,options.marks)(ctx)
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
  options.signal?.throwIfAborted()
  if(!blob)throw Error('Unable to export this image. Try a smaller photo.')
  return blob
 }finally{img.close();c.width=0}
}

export function mountRepair(video,zone,change,report){
 const host=document.createElement('div')
 host.className='repairPanel';host.hidden=true
 zone.closest('.workspace').after(host)
 host.innerHTML=`<div class="repairTop"><h2>Mark the watermark</h2>
 <div class="repairControls">
 <button type="button" data-mode="box" aria-pressed="true">Rectangle</button>
 <button type="button" data-mode="brush" aria-pressed="false">Brush</button>
 <label hidden>Size <input aria-label="Brush size" type="range" min="1" max="18" value="4"></label>
 <button type="button" data-undo>Undo</button><button type="button" data-clear>Clear</button>
 <button type="button" data-preview aria-pressed="false">Preview repair</button></div></div>
 <p>Drag over the mark, including its outline. ${video?'The same area is repaired on every frame. Move the slider to check other moments.':'For small letters, use the brush to keep more of the background.'}</p>
 <div class="repairFrame"><canvas aria-label="Draw a selection over the watermark"></canvas></div>
 ${video?'<label class="repairTime">Frame <input aria-label="Video position" type="range" min="0" step="0.01" value="0"><output></output></label>':''}
 <div class="repairBottom"><small>Use media you own or have permission to edit. Hidden details are estimated from nearby pixels.</small></div>`
 const find=s=>host.querySelector(s)
 const canvas=find('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 const layer=document.createElement('canvas'),brush=layer.getContext('2d')
 const preview=find('[data-preview]'),undo=find('[data-undo]'),clear=find('[data-clear]')
 const size=find('label input'),time=find('.repairTime input')
 const run=document.getElementById('run'),cancel=document.getElementById('cancelVideo')
 const originalParent=run.parentNode
 originalParent.querySelector('p').textContent=video?'Select the logo and preview several frames. Export records in real time. Keep this tab visible.':'Use the rectangle or brush to mark an area, then check the preview before exporting.'
 let source,url,ready=false,mode='box',marks=[],draft,active,locked=false,show=false,apply
 function controls(){
  clear.disabled=undo.disabled=preview.disabled=locked||!marks.length
  preview.setAttribute('aria-pressed',String(show))
  preview.textContent=show?'Back to selection':'Preview repair'
  run.disabled=locked||!ready||!marks.length||!!draft
  canvas.style.cursor=show?'default':'crosshair'
 }
 function paint(){
  if(!ready)return
  const {width:w,height:h}=canvas
  ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h)
  if(show){
   try{apply??=makeRepair(w,h,marks);apply(ctx)}catch(e){show=false;report(e)}
  }
  if(!show){
   brush.clearRect(0,0,w,h)
   brush.fillStyle=brush.strokeStyle='#3467ff'
   for(const mark of marks)markPath(brush,mark,w,h)
   if(draft)markPath(brush,draft,w,h)
   ctx.globalAlpha=.44;ctx.drawImage(layer,0,0);ctx.globalAlpha=1
  }
  controls()
 }
 function update(){
  draft=null;active=null;show=false;apply=null;change();paint()
 }
 function release(){
  ready=false;marks=[];draft=null;active=null;apply=null;show=false
  if(video&&source){source.onloadeddata=source.onseeked=source.onerror=null;source.pause();source.removeAttribute('src');source.load()}
  if(url)URL.revokeObjectURL(url)
  url=null;source=null;canvas.width=layer.width=0
  host.hidden=true;zone.hidden=false
  originalParent.append(run,cancel)
  controls()
 }
 function load(file){
  release()
  if(!file)return
  const media=source=document.createElement(video?'video':'img')
  const init=()=>{
   if(source!==media)return
   const w=video?media.videoWidth:media.naturalWidth,h=video?media.videoHeight:media.naturalHeight
   const scale=Math.min(1,1600/Math.max(w,h))
   canvas.width=layer.width=Math.max(1,Math.round(w*scale))
   canvas.height=layer.height=Math.max(1,Math.round(h*scale))
   if(video){
    time.value=0;time.max=Math.max(0,media.duration-.01)
    time.parentElement.hidden=!Number.isFinite(media.duration)
    find('output').textContent='0.00 s'
    media.onseeked=()=>{if(source===media)paint()}
   }
   host.hidden=false;zone.hidden=true
   find('.repairBottom').append(run,cancel)
   ready=true;paint()
   host.scrollIntoView({block:'nearest'})
  }
  if(video){media.muted=true;media.playsInline=true;media.preload='auto';media.onloadeddata=init}
  else media.onload=init
  media.onerror=()=>{if(source===media)report(Error('Unable to preview this file. Try another '+(video?'MP4 or WebM.':'JPG or PNG.')))}
  media.src=url=URL.createObjectURL(file)
 }
 if(time)time.oninput=()=>{
  if(!ready||locked)return
  source.currentTime=+time.value
  find('output').textContent=(+time.value).toFixed(2)+' s'
 }
 for(const b of host.querySelectorAll('[data-mode]'))b.onclick=()=>{
  mode=b.dataset.mode
  for(const other of host.querySelectorAll('[data-mode]'))other.setAttribute('aria-pressed',String(b===other))
  size.parentElement.hidden=mode!=='brush'
  show=false;paint()
 }
 function point(e){
  const box=canvas.getBoundingClientRect(),limit=x=>Math.max(0,Math.min(x,1))
  return [limit((e.clientX-box.left)/box.width),limit((e.clientY-box.top)/box.height)]
 }
 canvas.onpointerdown=e=>{
  if(!ready||show||locked||active!=null||e.button!==0)return
  active=e.pointerId;canvas.setPointerCapture(active)
  draft={mode,width:+size.value/100,points:[point(e)]}
  paint()
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==active||!draft)return
  if(mode==='box')draft.points[1]=point(e)
  else draft.points.push(point(e))
  paint()
 }
 canvas.onpointerup=e=>{
  if(e.pointerId!==active||!draft)return
  draft.points.push(point(e))
  marks.push(draft);update()
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.pointerId===active){active=null;draft=null;paint()}
 }
 undo.onclick=()=>{marks.pop();update()}
 clear.onclick=()=>{marks=[];update()}
 preview.onclick=()=>{show=!show;paint()}
 return {load,dispose:release,
  selection(){
   if(!ready||!marks.length)throw Error('Choose a file and mark the watermark first.')
   return marks.slice()
  },
  busy(flag){
   locked=flag
   for(const el of host.querySelectorAll('button,input'))if(el!==cancel)el.disabled=flag
   controls()
  }
 }
}

// Chrome's real-time canvas recording can include wall-clock stalls. In its
// seekable WebM layout, duration, blocks and seek cues share one tick scale.
// Keep every offset intact and adjust the scale only for a stretched recording.
export async function fitRecording(blob,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return blob
 const head=new Uint8Array(await blob.slice(0,1024).arrayBuffer())
 const matches=(i,bytes)=>bytes.every((v,k)=>head[i+k]===v)
 if(!matches(0,[0x1a,0x45,0xdf,0xa3]))return blob
 for(let i=4;i+37<=head.length;i++){
  if(matches(i,[0x16,0x54,0xae,0x6b])&&head[i+4]!==0x53)break
  if(head[i]!==0x15||!matches(i,[0x15,0x49,0xa9,0x66,0xa0,0x2a,0xd7,0xb1,0x83,0x0f,0x42,0x40,0x44,0x89,0x84]))continue
  if(!matches(i+19,[0x4d,0x80,0x86,67,104,114,111,109,101,0x57,0x41,0x86,67,104,114,111,109,101]))continue
  const ticks=new DataView(head.buffer).getFloat32(i+15)
  if(!Number.isFinite(ticks)||ticks<=seconds*1000+100)return blob
  const scale=Math.round(seconds*1e9/ticks)
  if(scale<1)return blob
  head.set([scale>>>16,scale>>>8,scale],i+9)
  return new Blob([head,blob.slice(head.length)],{type:blob.type})
 }
 return blob
}

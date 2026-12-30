import {openDelivery} from './delivery.js?v=a5f438b62756'
// The visual crop rectangle uses fractions of the visible, rotated page.
export function cropPanel({dialog,ic,s,pageRange,canvas,preview,submit}){
 const {w,h}=s.data
 const d=dialog('cropDesk','Crop and resize')
 d.innerHTML=`<div class="cropView"><div class="cropSheet"><div class="cropFrame">
 ${['nw','n','ne','e','se','s','sw','w'].map(dir=>'<i data-edge="'+dir+'"></i>').join('')}
 </div></div></div>
 <form class="cropForm">
  <div class="panelHead"><strong>Crop and resize</strong><button type="button" data-close aria-label="Close">${ic('close')}</button></div>
  <div class="cropScroll"><p>Drag the handles to crop page #${s.index+1}. Set the output size below.</p>
  <label>Page presets<select name="preset"><option value="">Custom</option><option>A4</option><option>A3</option><option>A5</option><option>Letter</option><option>Legal</option><option>Original</option></select></label>
  <label>Measurement<select name="unit"><option value="72">Inches</option><option value="${72/25.4}">Millimeters</option><option value="1">Points</option></select></label>
  <div class="sizeFields"><label>Width<input type="number" name="width" step="any" required min="0.01"></label>${ic('link',15)}<label>Height<input type="number" name="height" required step="any" min="0.01"></label></div>
  <label><input name="lock" type="checkbox" checked> Keep proportions</label>
  <fieldset><legend>Apply to</legend>
   <label><input type="radio" name="scope" value="current" checked> Current page</label>
   <label><input type="radio" name="scope" value="all"> All pages</label>
   <label><input type="radio" name="scope" value="range"> Page range</label>
   <input name="pages" aria-label="Page range" placeholder="2, 5-8" disabled>
  </fieldset>
  <p>Cropping hides content outside the frame. It does not redact it.</p>
  </div><div class="cropFoot"><button type="button" data-reset>Reset</button><button type="button" data-close>Cancel</button><button class="accent">${canvas?'Apply as PDF':'Apply'}</button></div>
 </form>`
 const sheet=d.querySelector('.cropSheet'),frame=d.querySelector('.cropFrame'),form=d.querySelector('form'),f=form.elements
 const original=preview||canvas||document.querySelector('#paper canvas'),c=document.createElement('canvas')
 c.width=original.width;c.height=original.height;c.getContext('2d').drawImage(original,0,0)
 sheet.prepend(c)
 sheet.style.aspectRatio=w+'/'+h
 sheet.style.width='min(100%, calc(100cqh * '+w/h+'))'
 let box,width,height
 function showSize(){
  f.width.value=+(width/f.unit.value).toFixed(3)
  f.height.value=+(height/f.unit.value).toFixed(3)
 }
 function draw(){
  const {l,t,r,b}=box
  Object.assign(frame.style,{left:l*100+'%',top:t*100+'%',width:(r-l)*100+'%',height:(b-t)*100+'%'})
  width=(r-l)*w;height=(b-t)*h
  f.preset.value=''
  showSize()
 }
 function reset(){box={l:0,t:0,r:1,b:1};form.reset();f.pages.setCustomValidity('');f.pages.disabled=true;draw()}
 reset()
 d.querySelector('[data-reset]').onclick=reset
 f.preset.onchange=()=>{
  const sizes={A4:[595.28,841.89],A3:[841.89,1190.55],A5:[419.53,595.28],Letter:[612,792],Legal:[612,1008],Original:[w,h]}
  const size=sizes[f.preset.value]
  if(!size)return
  if(w>h&&f.preset.value!=='Original')size.reverse()
  ;[width,height]=size
  showSize()
 }
 f.unit.onchange=showSize
 for(const input of [f.width,f.height])input.oninput=()=>{
  const value=input.valueAsNumber*+f.unit.value
  if(!Number.isFinite(value)||value<=0)return
  const ratio=width/height
  if(input===f.width){width=value;if(f.lock.checked){height=width/ratio;f.height.value=+(height/f.unit.value).toFixed(3)}}
  else{height=value;if(f.lock.checked){width=height*ratio;f.width.value=+(width/f.unit.value).toFixed(3)}}
  f.preset.value=''
 }
 form.onchange=()=>{f.pages.disabled=f.scope.value!=='range'}
 frame.onpointerdown=e=>{
  e.preventDefault();frame.setPointerCapture(e.pointerId)
  const dir=e.target.dataset.edge,start={...box},rect=sheet.getBoundingClientRect()
  const bound=(v,min,max)=>Math.min(max,Math.max(min,v))
  frame.onpointermove=p=>{
   const x=(p.clientX-e.clientX)/rect.width,y=(p.clientY-e.clientY)/rect.height
   const {l,t,r,b}=start
   if(!dir){
    const dx=bound(x,-l,1-r),dy=bound(y,-t,1-b)
    box={l:l+dx,t:t+dy,r:r+dx,b:b+dy}
   }else{
    if(dir.includes('w'))box.l=bound(l+x,0,r-.03)
    if(dir.includes('e'))box.r=bound(r+x,l+.03,1)
    if(dir.includes('n'))box.t=bound(t+y,0,b-.03)
    if(dir.includes('s'))box.b=bound(b+y,t+.03,1)
   }
   draw()
  }
  frame.onlostpointercapture=()=>{frame.onpointermove=null}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  let pages
  try{pages=pageRange(f.scope.value==='all'?'1-'+s.count:f.scope.value==='range'?f.pages.value:String(s.index+1),s.count)}
  catch(err){f.pages.setCustomValidity(err.message);f.pages.reportValidity();f.pages.oninput=()=>f.pages.setCustomValidity('');return}
  d.close()
  submit({box,width,height,pages})
 }
}

export function finishPanel({dialog,withWait,ic,esc,fmt,file,kind,asPdf,convert,download,printDocument,action,alive}){
 const d=dialog('finishDesk','Save and share')
 const icons={download:'M12 3v11m-4-4 4 4 4-4M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',envelope:'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM4 7l8 6 8-6',pen:'M4 16l1-4 10-10 4 4L9 16l-5 1zM13 4l4 4M3 21q4-4 8-1t9-2',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',phone:'M6 2h12v20H6zM11 19h2',fax:'M6 9V3h12v6M3 9h18v12H3zM7 13v4m4-4h1m4 0h1m-6 4h1m4 0h1'}
 Object.assign(icons,{
  pdf:'M6 3h8l5 5v13H5V3h1m8 0v6h5M7.5 17c3-2 6-8 4-9s0 8 5 8c1-2-9-2-9 1Z',
  word:'M5 3h10l4 4v14H5zM14 3v5h5M8 11l2 6 2-4 2 4 2-6',
  sheet:'M5 3h10l4 4v14H5zM14 3v5h5M5 11h14M5 16h14M10 11v10',
  slides:'M2 4h20M4 4v13h16V4M12 17v4m-3 0h6M8 13v-2m4 2V8m4 5V9',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 4 4 4-6 5 6M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  pages2:'M8 7h11a2 2 0 0 1 2 2v11H8zM4 16H3V3h13v1M11 14h7m-3.5-3.5v7',
  order:'M3 4h7v10H3zM14 10h7v10h-7zM14 5h6l-2-2m2 2-2 2M10 19H4l2-2m-2 2 2 2',
  compressFile:'M3 3l6 6m-5 0h5V4m12-1-6 6m0-5v5h5M3 21l6-6m-5 0h5v5m12 1-6-6m0 5v-5h5',
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2'
 })
 const tile=([id,title,icon])=>`<button data-task="${id}"><span class="taskIcon" aria-hidden="true">${icons[icon]?'<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[icon]+'"/></svg>':ic(icon,21)}</span><span>${title}</span></button>`
 const group=(title,items)=>'<section><h3>'+title+'</h3><div>'+items.map(tile).join('')+'</div></section>'
 const share=['share','Share','share'],print=['print','Print','print'],mail=['email','Email','envelope'],sign=['request','Request signatures','pen']
 d.innerHTML=`<div class="panelHead"><strong>Save and share</strong><button data-close aria-label="Close">${ic('close')}</button></div>
 <div class="pinnedTools finishBody">
 ${group('Suggested',[['pdf','Download PDF','download'],print,mail,sign,share])}
 </div><div class="finishBody moreActions">
 ${group('Save as',[['pdf','PDF','pdf'],['docx','Word','word'],['xlsx','Excel','sheet'],['pptx','PowerPoint','slides'],['image','Image','image']])}
 ${group('Collaborate',[sign,share,['fill','Request fill link','link']])}
 ${group('Send to',[mail,['phone','Phone','phone'],['fax','Save for fax','fax'],print])}
 ${group('More tools',[['merge','Merge','pages2'],['arrange','Rearrange pages','order'],['compress','Compress','compressFile']])}
 </div><div class="finishNote" role="status" hidden></div>`
 const note=d.querySelector('.finishNote')
 function show(text){note.hidden=false;note.textContent=text}
 function option(label,run){
  const button=document.createElement('button');button.textContent=label;button.onclick=run
  note.append(button)
 }
 const name=file.name.replace(/\.[^.]+$/,'')+'-edited'
 async function send(id){
  if(['email','request','fill','fax'].includes(id))return openDelivery({id,dialog,file,asPdf,download,name,ic})
  const shareData={files:[file],title:file.name}
  if(navigator.canShare?.(shareData)){
   show(id==='phone'?'Choose a nearby device or messaging app.':'Choose a sharing destination.')
   await navigator.share(shareData)
   return
  }
  show('This browser cannot share files directly. Send a copy through email or your messaging app.')
  option('Email',()=>send('email'))
  option('Download PDF',()=>d.querySelector('[data-task=pdf]').click())
 }
 let running=false
 for(const group of d.querySelectorAll('.finishBody'))group.onclick=async e=>{
  const id=e.target.closest('[data-task]')?.dataset.task
  if(!id||running)return
  if(id==='print'){d.close();return printDocument()}
  if(id==='merge'||id==='arrange'){d.close();return action(id)}
  running=true
  try{
   if(['request','email','fill','share','phone','fax'].includes(id))return await send(id)
   show('Preparing your file on this device…')
   const out=id===kind?file:await withWait(async()=>convert(id,await asPdf(file)))
   if(!d.open||!alive())return
   const ext=out.name.split('.').pop()
   download(out,name+(id==='compress'?'-compressed':'')+'.'+ext,id===kind)
   show((id==='image'?'Page images in a ZIP':id==='compress'?'Compressed PDF':'Download ready')+' · '+fmt(out.size))
  }catch(err){show(err.name==='AbortError'?'Sharing cancelled.':err.message)}
  finally{running=false}
 }
}

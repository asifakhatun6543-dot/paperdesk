// The visual crop rectangle uses fractions of the visible, rotated page.
export function cropPanel({dialog,ic,s,pageRange,submit}){
 const {w,h}=s.data
 const d=dialog('cropDesk','Crop and resize')
 d.innerHTML=`<div class="cropView"><div class="cropSheet"><div class="cropFrame">
 ${['nw','n','ne','e','se','s','sw','w'].map(dir=>'<i data-edge="'+dir+'"></i>').join('')}
 </div></div></div>
 <form class="cropForm">
  <header><strong>Crop and resize</strong><button type="button" data-close aria-label="Close">${ic('close')}</button></header>
  <p>Drag the handles to crop page #${s.index+1}. Set the output size below.</p>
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
  <div class="cropFoot"><button type="button" data-reset>Reset</button><button type="button" data-close>Cancel</button><button class="accent">Apply</button></div>
 </form>`
 const sheet=d.querySelector('.cropSheet'),frame=d.querySelector('.cropFrame'),form=d.querySelector('form'),f=form.elements
 const original=document.querySelector('#paper canvas'),c=document.createElement('canvas')
 c.width=original.width;c.height=original.height;c.getContext('2d').drawImage(original,0,0)
 sheet.prepend(c)
 sheet.style.aspectRatio=w+'/'+h
 sheet.style.width='min(100%, calc((100dvh - 100px) * '+w/h+'))'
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
 function reset(){box={l:0,t:0,r:1,b:1};draw()}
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

export function finishPanel({dialog,ic,esc,fmt,file,kind,asPdf,convert,download,printDocument,action,alive}){
 const d=dialog('finishDesk','What would you like to do?')
 const icons={print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',phone:'M6 2h12v20H6zM11 19h2',fax:'M6 9V3h12v6M3 9h18v12H3zM7 13v4m4-4h1m4 0h1m-6 4h1m4 0h1'}
 const tile=([id,title,icon])=>`<button data-task="${id}">${icons[icon]?'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[icon]+'"/></svg>':ic(icon,21)}${title}</button>`
 const group=(title,items)=>'<section><h3>'+title+'</h3><div>'+items.map(tile).join('')+'</div></section>'
 const share=['share','Share','share'],print=['print','Print','print'],mail=['email','Email','envelope'],sign=['request','Request e-signatures','pen']
 d.innerHTML=`<header><strong>What would you like to do?</strong><button data-close aria-label="Close">${ic('close')}</button></header>
 <div class="deskFile">${ic('pages',16)}<span>${esc(file.name)}</span>${fmt(file.size)}</div>
 <div class="finishBody">
 ${group('Suggested',[['pdf','Download PDF','download'],print,mail,sign,share])}
 ${group('Save as',[['pdf','PDF','word'],['docx','Word','word'],['xlsx','Excel','sheet'],['pptx','PowerPoint','slides'],['image','Image','image']])}
 ${group('Collaborate',[sign,share,['fill','Link to fill','link']])}
 ${group('Send to',[mail,['phone','Phone','phone'],['fax','Fax','fax'],print])}
 ${group('More tools',[['merge','Merge','pages2'],['arrange','Rearrange pages','order'],['compress','Compress','compressFile']])}
 </div><div class="finishNote" role="status" hidden></div>`
 const note=d.querySelector('.finishNote')
 function show(text){note.hidden=false;note.textContent=text}
 function option(label,run){
  const button=document.createElement('button');button.textContent=label;button.onclick=run
  note.append(button)
 }
 const name=file.name.replace(/\.[^.]+$/,'')+'-edited'
 const suggestions={
  request:['Please sign this document','Please sign the attached document and send the signed copy back to me.'],
  fill:['Please fill out this document','Please complete the attached document and return it to me.']
 }
 function draft(id){
  const [subject,body]=suggestions[id]||[file.name,'Please find my document attached.']
  show((id==='fill'?'A public fill link needs a hosting service. You can send a copy by email. ':'')+'Download the file and attach it to your email draft. No file is sent automatically.')
  option('Download '+kind.toUpperCase(),()=>download(file,name+'.'+kind,true))
  option('Open email draft',()=>{location.href='mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)})
 }
 async function send(id){
  if(id==='email'||suggestions[id])return draft(id)
  const shareData={files:[file],title:file.name}
  if(navigator.canShare?.(shareData)){
   show(id==='fax'?'Choose your fax app.':id==='phone'?'Choose a nearby device or messaging app.':'Choose a sharing destination.')
   await navigator.share(shareData)
   return
  }
  show(id==='fax'?'Fax requires your own fax app or service. Download a PDF to send through it.':'This browser cannot share files directly. Attach a copy to an email or messaging app.')
  if(id!=='fax')option('Email',()=>draft('email'))
  option('Download PDF',()=>d.querySelector('[data-task=pdf]').click())
 }
 let running=false
 d.querySelector('.finishBody').onclick=async e=>{
  const id=e.target.closest('[data-task]')?.dataset.task
  if(!id||running)return
  if(id==='print'){d.close();return printDocument()}
  if(id==='merge'||id==='arrange'){d.close();return action(id)}
  running=true
  try{
   if(['request','email','fill','share','phone','fax'].includes(id))return await send(id)
   show('Preparing your file on this device…')
   const out=id===kind?file:await convert(id,await asPdf(file))
   if(!d.open||!alive())return
   const ext=out.name.split('.').pop()
   download(out,name+(id==='compress'?'-compressed':'')+'.'+ext,id===kind)
   show((id==='image'?'Page images in a ZIP':id==='compress'?'Compressed PDF':'Download ready')+' · '+fmt(out.size))
  }catch(err){show(err.name==='AbortError'?'Sharing cancelled.':err.message)}
  finally{running=false}
 }
}

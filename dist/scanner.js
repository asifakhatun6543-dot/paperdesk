// One image per page. The decoded source and export canvas are released after
// each page, even when the browser cannot decode one of the camera files.
export function pageSize(mode,w,h){
 if(mode==='Original ratio')return [w*.75,h*.75]
 const dims=mode==='Letter'?[612,792]:[595,842]
 return w>h?dims.reverse():dims
}

export function applyTone(pixels,tone){
 if(tone==='Color')return
 for(let i=0;i<pixels.length;i+=4){
  const gray=(77*pixels[i]+150*pixels[i+1]+29*pixels[i+2])>>8
  pixels[i]=pixels[i+1]=pixels[i+2]=tone==='Grayscale'?gray:gray<160?0:255
 }
}

function drawPage(c,image,angle,limit,tone){
 const sideways=angle===90||angle===270
 const scale=Math.min(1,limit/Math.max(image.width,image.height))
 const w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale))
 c.width=sideways?h:w;c.height=sideways?w:h
 const ctx=c.getContext('2d',{willReadFrequently:tone!=='Color'})
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,c.width,c.height)
 ctx.translate(c.width/2,c.height/2)
 ctx.rotate(angle*Math.PI/180)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(image,-w/2,-h/2,w,h)
 if(tone!=='Color'){
  const data=ctx.getImageData(0,0,c.width,c.height)
  applyTone(data.data,tone)
  ctx.putImageData(data,0,0)
 }
}

export async function createScanPDF(files,options,pdf,insertPage){
 for(const [index,file] of files.entries()){
  options.signal?.throwIfAborted()
  options.progress?.(index+1,files.length)
  let image
  try{image=await createImageBitmap(file)}
  catch{throw Error('Could not read page '+(index+1)+'. Retake the photo or choose a JPG or PNG.')}
  const c=document.createElement('canvas')
  try{
   drawPage(c,image,options.angles?.[index]||0,3000,options.tone||'Color')
   await insertPage(pdf,c,...pageSize(options.mode,c.width,c.height),.92)
  }finally{image.close();c.width=0}
 }
 return pdf.save()
}

// The browser camera is requested only by an explicit button click.
// A late permission grant must never restart a closed camera.
export function mountScanner({zone,list,icon,add,replace}){
 const panel=zone.parentElement
 panel.classList.add('scanSource')
 panel.querySelector('h2').textContent='Scan pages'
 zone.querySelector('strong').textContent='Choose photos'
 zone.insertAdjacentHTML('beforebegin',`
  <button type="button" id="openCamera" class="primary">${icon('camera',21)} Open camera</button>
  <input id="nativePhoto" type="file" accept="image/*" capture="environment" hidden>
  <dialog id="scanCamera" aria-labelledby="cameraTitle">
   <div class="row"><h2 id="cameraTitle">Scan a page</h2><button type="button" class="iconbtn" id="cameraClose" aria-label="Close camera">${icon('close')}</button></div>
   <div class="cameraFrame"><video muted autoplay playsinline></video><canvas hidden></canvas></div>
   <p role="status" id="cameraInfo"></p>
   <div class="cameraControls">
    <button type="button" id="nativeCapture" class="secondary" hidden>Use device camera or photos</button>
    <button type="button" id="retake" class="secondary" hidden>Retake</button>
    <button type="button" id="shutter" class="primary" disabled>${icon('camera',20)} Take photo</button>
    <button type="button" id="acceptShot" class="primary" hidden>Use photo</button>
   </div>
  </dialog>`)
 const find=selector=>panel.querySelector(selector)
 const dialog=find('#scanCamera'),video=find('video'),still=find('canvas')
 const open=find('#openCamera'),native=find('#nativePhoto'),fallback=find('#nativeCapture')
 const shutter=find('#shutter'),retake=find('#retake'),accept=find('#acceptShot'),info=find('#cameraInfo')
 const controller=new AbortController(),angles=new WeakMap()
 let stream,session=0,serial=0,renderId=0,pages=[]
 function stop(){
  session++
  stream?.getTracks().forEach(track=>track.stop())
  stream=null
  video.srcObject=null
 }
 function close(){
  stop()
  still.width=0
  if(dialog.open)dialog.close()
 }
 function failed(){
  stop()
  video.hidden=still.hidden=shutter.hidden=accept.hidden=retake.hidden=true
  fallback.hidden=false
  info.textContent='Camera unavailable. Check camera permission or choose photos from your device.'
 }
 async function start(){
  stop()
  const ticket=session
  video.hidden=shutter.hidden=false
  still.hidden=retake.hidden=accept.hidden=fallback.hidden=true
  shutter.disabled=true;accept.disabled=false
  info.textContent='Allow camera access to photograph a document.'
  if(!dialog.open)dialog.showModal()
  try{
   const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{
    facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}
   }})
   if(ticket!==session||!dialog.open){media.getTracks().forEach(t=>t.stop());return}
   stream=media
   const track=media.getVideoTracks()[0]
   track.onended=()=>{if(session===ticket)failed()}
   video.srcObject=media
   await video.play()
   if(ticket!==session)return
   shutter.disabled=false
   info.textContent='Keep all four corners in view. Only this page will be captured.'
  }catch{if(ticket===session)failed()}
 }
 open.onclick=()=>{
  if(pages.length>=30){open.focus();return}
  if(navigator.mediaDevices?.getUserMedia)start()
  else native.click()
 }
 native.onchange=()=>{
  const photo=native.files[0];native.value=''
  if(!photo||!panel.isConnected)return
  if(!/\.(png|jpe?g|webp|bmp)$/i.test(photo.name)&&photo.type.startsWith('image/')){
   // Some mobile cameras supply an extensionless photo or HEIC image.
   createImageBitmap(photo).then(image=>{
    const c=document.createElement('canvas')
    try{drawPage(c,image,0,3000,'Color')}finally{image.close()}
    c.toBlob(blob=>{if(panel.isConnected&&blob)add([new File([blob],'scan.jpg',{type:'image/jpeg'})])},'image/jpeg',.95)
   }).catch(()=>{if(panel.isConnected){dialog.showModal();failed()}})
  }else add([photo])
 }
 fallback.onclick=()=>{close();native.click()}
 find('#cameraClose').onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 shutter.onclick=()=>{
  if(!video.videoWidth||!video.videoHeight)return
  still.width=video.videoWidth;still.height=video.videoHeight
  still.getContext('2d').drawImage(video,0,0)
  stop()
  video.hidden=shutter.hidden=true
  still.hidden=accept.hidden=retake.hidden=false
  info.textContent='Check that all the text is clear before adding this page.'
  accept.focus()
 }
 retake.onclick=start
 accept.onclick=()=>{
  const ticket=session
  accept.disabled=true
  still.toBlob(blob=>{
   if(ticket!==session||!dialog.open)return
   if(!blob){info.textContent='Could not save this photo. Please retake it.';accept.disabled=false;return}
   close()
   add([new File([blob],'scan-'+(++serial)+'.jpg',{type:'image/jpeg'})])
  },'image/jpeg',.95)
 }
 window.addEventListener('pagehide',close,{signal:controller.signal})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&dialog.open&&!video.hidden)close()
 },{signal:controller.signal})

 function render(files){
  pages=files
  const id=++renderId
  const tone=document.getElementById('f-tone').value
  open.disabled=files.length>=30
  open.lastChild.textContent=files.length>=30?' Page limit reached':files.length?' Scan another page':' Open camera'
  const action=(i,key,label,glyph)=>`<button type="button" class="iconbtn" data-page-action="${key}" aria-label="${label} page ${i+1}" title="${label}">${icon(glyph,17)}</button>`
  list.innerHTML=files.map((f,i)=>`<div class="scanRow" data-page-index="${i}">
   <canvas width="120" height="160" aria-label="Preview page ${i+1}"></canvas>
   <div><strong>Page ${i+1}</strong><div class="scanPageControls">
    ${i?action(i,'up','Move up','up'):''}${i+1<files.length?action(i,'down','Move down','down'):''}
    ${action(i,'rotate','Rotate','rotate')}${action(i,'remove','Remove','close')}
   </div></div></div>`).join('')
  // Decode one thumbnail at a time to bound memory on phones.
  async function thumbnails(){
   for(const [i,file] of files.entries()){
    const row=list.children[i]
    if(id!==renderId||!row)return
    try{
     const bitmap=await createImageBitmap(file)
     try{
      if(id!==renderId)return
      drawPage(row.querySelector('canvas'),bitmap,angles.get(file)||0,200,tone)
     }finally{bitmap.close()}
    }catch{row.querySelector('strong').textContent='Page '+(i+1)+' · Cannot read image'}
   }
  }
  thumbnails()
 }
 list.onclick=e=>{
  const b=e.target.closest('[data-page-action]')
  if(!b||b.disabled)return
  const i=Number(b.closest('.scanRow').dataset.pageIndex),next=pages.slice()
  const action=b.dataset.pageAction
  if(action==='rotate')angles.set(next[i],((angles.get(next[i])||0)+90)%360)
  else if(action==='remove')next.splice(i,1)
  else{
   const to=i+(action==='up'?-1:1)
   ;[next[i],next[to]]=[next[to],next[i]]
  }
  replace(next)
 }
 return {render,angles:()=>pages.map(f=>angles.get(f)||0),
  dispose(){renderId++;controller.abort();close()},
  busy(flag){open.disabled=flag||pages.length>=30;for(const b of list.querySelectorAll('button'))b.disabled=flag}
 }
}

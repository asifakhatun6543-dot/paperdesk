// All gallery images and edits are scoped to the open document.
export function bitmap(width,height){
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(width));c.height=Math.max(1,Math.round(height))
 return c
}
export function cloneImage(im){
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height
 const k=Math.min(1,Math.sqrt(8000000/(w*h)),8192/Math.max(w,h))
 const c=bitmap(w*k,h*k)
 c.getContext('2d').drawImage(im,0,0,c.width,c.height)
 return c
}
export function png(c){
 return new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('Try a smaller area.')),'image/png'))
}
export async function copyPNG(c){
 if(!window.ClipboardItem||!navigator.clipboard?.write)throw Error('Clipboard unavailable. Use Save PNG.')
 await navigator.clipboard.write([new ClipboardItem({'image/png':png(c)})])
}
export function turn(im,angle=0,flipX=false,flipY=false){
 const swap=angle%180!==0,c=bitmap(swap?im.height:im.width,swap?im.width:im.height)
 const g=c.getContext('2d')
 g.translate(c.width/2,c.height/2);g.rotate(angle*Math.PI/180)
 g.scale(flipX?-1:1,flipY?-1:1);g.drawImage(im,-im.width/2,-im.height/2)
 return c
}
export function point(c,e){
 const r=c.getBoundingClientRect()
 return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
}
export function cropImage(im,box){
 const x=Math.floor(box.x*im.width),y=Math.floor(box.y*im.height)
 const w=Math.min(im.width-x,Math.round(box.w*im.width)),h=Math.min(im.height-y,Math.round(box.h*im.height))
 if(w<2||h<2)throw Error('Select a larger area.')
 const c=bitmap(w,h);c.getContext('2d').drawImage(im,-x,-y);return c
}
export function rectangle(el,box){
 Object.assign(el.style,{left:box.x*100+'%',top:box.y*100+'%',width:box.w*100+'%',height:box.h*100+'%'})
}
export function dragBox(c,rect,change){
 c.onpointerdown=e=>{
  if(e.button||!e.isPrimary)return
  e.preventDefault()
  const [x,y]=point(c,e);c.setPointerCapture(e.pointerId)
  c.onpointermove=ev=>{
   const [u,v]=point(c,ev),b={x:Math.min(x,u),y:Math.min(y,v),w:Math.abs(u-x),h:Math.abs(v-y)}
   rectangle(rect,b);rect.hidden=false;change(b)
  }
  c.onpointerup=c.onpointercancel=ev=>{
   c.onpointermove(ev);c.onpointermove=c.onpointerup=c.onpointercancel=null
  }
 }
}
const studioPaths={
 flip:'M3 11a9 9 0 1 1 3 8M3 4v7h7m1-1 4 4-4 4-4-4z',
 crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
 erase:'M9 20H6l-4-4L15 3l7 7-10 10H9m-2-9 7 7m-2 2h10',
 adjust:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 close:'M6 6l12 12M6 18 18 6',undo:'M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-2',redo:'M16 4l5 5-5 5m4-5H10a6 6 0 0 0 0 12h2',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',apply:'M4 12l5 5L20 6',copy:'M8 8h13v13H8zM4 16H3V3h13v1m-2 10h3m-3 0h-2m2-2v4',
 gallery:'M3 3h18v18H3zM3 16l5-5 4 4 4-6 5 7M9 7h.4',
 upload:'M12 16V3M7 8l5-5 5 5M4 15v6h16v-6',capture:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 left:'M3 4v6h6M3 10a9 9 0 1 1 2 8',right:'M21 4v6h-6m6 0a9 9 0 1 0-2 8',
 fx:'M12 2v3m0 5v4m0 5v3M8 5 2 19h6zM16 5l6 14h-6z',
 fy:'M2 12h3m5 0h4m5 0h3M5 8l14-6v6zM5 16l14 6v-6z',
 auto:'M5 16 17 4l3 3L8 19zM13 8l3 3M5 2v6M2 5h6m10 10v6m-3-3h6'
}
function decorate(scope){
 for(const b of scope.querySelectorAll('button')){
  const op=b.dataset.tab||b.dataset.do,path=studioPaths[op]
  if(!path)continue
  if(b.hasAttribute('aria-label'))b.textContent=''
  b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>')
 }
}
export function editImage(original,gallery,apply){
 const d=document.createElement('dialog')
 d.className='imageStudio';d.setAttribute('aria-label','Edit your image')
 d.innerHTML=`<div class="studioheader"><strong>Edit your image</strong><span class="studioSize"></span><button data-do="close" aria-label="Close">×</button></div>
 <div class="studionav"><button data-tab="flip">Transform</button><button data-tab="crop">Crop</button><button data-tab="erase">Erase</button><button data-tab="adjust">Adjust</button>
 <button data-do="undo" title="Undo" aria-label="Undo">↶</button><button data-do="redo" title="Redo" aria-label="Redo">↷</button></div>
 <div class="studioControls"></div>
 <section class="studioStage"><div><canvas></canvas><i hidden></i></div></section>
 <div class="studioaside"><button data-do="plus" aria-label="Zoom in">+</button><button data-do="minus" aria-label="Zoom out">−</button></div>
 <div class="studioGallery" hidden><div class="studionav"><button data-do="all">All images</button><button data-do="recent">Recently added</button></div><div></div>
 <section class="studioCamera" hidden><video autoplay muted playsinline></video><button data-do="snap">Take photo</button> <button data-do="stop">Cancel</button></section>
 <div class="studiofooter"><button data-do="upload">Upload image</button><button data-do="capture">Camera</button></div>
 <input type="file" accept="image/*" multiple hidden><input type="file" accept="image/*" capture="environment" hidden></div>
 <small role="status"></small>
 <div class="studiofooter studioActions"><button data-do="gallery">Gallery</button><button data-do="copy">Save as copy</button><button data-do="apply">Apply changes</button></div>`
 decorate(d)
 document.body.append(d)
 const $=q=>d.querySelector(q),view=$('canvas'),rect=$('i'),controls=$('.studioControls'),stage=$('.studioStage'),grid=$('.studioGallery')
 const msg=t=>$('small').textContent=t
 let history=[cloneImage(original)],index=0,tab='',zoom=1,box,dirty=false
 const image=()=>history[index]
 const button=op=>$('[data-do="'+op+'"]')
 const push=c=>{
  history.splice(index+1);history.push(c)
  let pixels=history.reduce((n,item)=>n+item.width*item.height,0)
  while(history.length>2&&(pixels>24000000||history.length>25)){
   const item=history.shift();pixels-=item.width*item.height
  }
  index=history.length-1;dirty=false;sync()
 }
 function fit(){
  if(!stage.clientWidth)return
  const f=Math.min((stage.clientWidth-24)/view.width,(stage.clientHeight-24)/view.height)*zoom
  view.style.width=Math.max(1,view.width*f)+'px'
 }
 function render(){
  const src=image()
  view.width=src.width;view.height=src.height
  $('.studioSize').textContent=src.width+' × '+src.height+' px'
  view.getContext('2d').drawImage(src,0,0);fit()
  button('undo').disabled=!index&&!dirty;button('redo').disabled=index===history.length-1
 }
 function adjust(){
  const [light,contrast,alpha]=[...controls.querySelectorAll('input')].map(i=>+i.value/100)
  render()
  const g=view.getContext('2d'),pixels=g.getImageData(0,0,view.width,view.height),data=pixels.data
  for(let i=0;i<data.length;i+=4){
   for(let j=i;j<i+3;j++)data[j]=(data[j]*light-128)*contrast+128
   data[i+3]*=alpha
  }
  g.putImageData(pixels,0,0);dirty=true;button('undo').disabled=false
 }
 function sync(){
  msg('');box=null;rect.hidden=true;view.onpointerdown=null;view.onpointermove=null;dirty=false
  for(const b of d.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
  view.style.cursor=['erase','crop'].includes(tab)?'crosshair':'default'
  view.style.touchAction=['erase','crop'].includes(tab)?'none':'auto'
  controls.innerHTML=({
   flip:'<button data-do="fx">Flip horizontal</button><button data-do="fy">Flip vertical</button><button data-do="left">Rotate left</button><button data-do="right">Rotate right</button>',
   crop:'<button data-do="crop">Apply crop</button><span>Drag across the image to select a crop.</span>',
   erase:'<label>Thickness <input type="range" min="2" max="64" value="15"></label>',
   adjust:'<button data-do="auto">Auto adjust</button>'+['Brightness','Contrast','Opacity'].map((name,i)=>'<label>'+name+'<input type="range" min="0" max="'+(i===2?100:200)+'" value="100"></label>').join('')
  })[tab]
  decorate(controls)
  render()
  if(tab==='crop')dragBox(view,rect,b=>box=b)
  if(tab==='adjust')controls.oninput=adjust
  else controls.oninput=null
  if(tab==='erase')view.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return
   const g=view.getContext('2d')
   view.setPointerCapture(e.pointerId)
   g.save();g.globalCompositeOperation='destination-out';g.lineCap='round'
   g.lineWidth=Number(controls.querySelector('input').value)*view.width/view.clientWidth
   let [x,y]=point(view,e)
   const stroke=ev=>{
    const [a,b]=point(view,ev)
    g.beginPath();g.moveTo(x*view.width,y*view.height);g.lineTo(a*view.width+.01,b*view.height);g.stroke()
    x=a;y=b
   }
   stroke(e);view.onpointermove=stroke
   view.onpointerup=view.onpointercancel=ev=>{
    view.onpointermove=view.onpointerup=view.onpointercancel=null;g.restore()
    if(ev.type==='pointercancel')return render()
    const size=controls.querySelector('input').value
    push(cloneImage(view));controls.querySelector('input').value=size
   }
  }
 }
 function toggle(show){
  stopCamera();msg('')
  grid.hidden=!show;stage.hidden=show;controls.hidden=show;$('.studionav').hidden=show;$('.studioaside').hidden=show
  $('.studioActions').hidden=show;$('strong').textContent=show?'Image gallery':'Edit your image'
  $('.studioSize').hidden=show
  if(show)list(false)
  else fit()
 }
 function list(recent){
  const container=$('.studioGallery>div:not([class])');container.replaceChildren()
  for(const key of ['all','recent'])button(key).setAttribute('aria-pressed',recent===(key==='recent'))
  for(const im of recent?gallery.slice(0,6):gallery){
   const tile=document.createElement('div'),use=document.createElement('button'),remove=document.createElement('button')
   const thumb=bitmap(160,120),k=Math.min(160/im.width,120/im.height)
   thumb.getContext('2d').drawImage(im,(160-im.width*k)/2,(120-im.height*k)/2,im.width*k,im.height*k)
   use.append(thumb);use.title='Edit image'
   use.onclick=()=>{toggle(false);push(im)}
   remove.textContent='×';remove.title='Remove from gallery'
   remove.onclick=()=>{gallery.splice(gallery.indexOf(im),1);list(recent)}
   tile.append(use,remove);container.append(tile)
  }
 }
 function add(c){
  gallery.unshift(c)
  let total=0
  for(const [i,im] of gallery.entries()){
   total+=im.width*im.height
   if(i>=30||total>32000000){gallery.length=i;break}
  }
 }
 add(history[0])
 for(const input of grid.querySelectorAll('input'))input.onchange=async()=>{
  for(const file of [...input.files].slice(0,30)){
   try{const im=await createImageBitmap(file);add(cloneImage(im));im.close()}
   catch{msg('Choose a supported picture.')}
  }
  input.value='';list(false)
 }
 const camera=$('.studioCamera'),video=$('video')
 let feed,token=0
 function stopCamera(){
  token++
  feed?.getTracks().forEach(t=>t.stop());feed=null;video.srcObject=null
  camera.hidden=true;button('capture').disabled=false
 }
 async function capture(){
  if(!navigator.mediaDevices?.getUserMedia)return grid.querySelector('input[capture]').click()
  const id=++token
  button('capture').disabled=true
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
   if(token!==id||!d.open||grid.hidden){stream.getTracks().forEach(t=>t.stop());return}
   feed=stream;video.srcObject=feed;camera.hidden=false;await video.play()
  }catch{
   if(id===token){stopCamera();msg('Camera unavailable. Allow camera access or upload an image.')}
  }
 }
 const resize=new ResizeObserver(fit)
 d.onclose=()=>{stopCamera();resize.disconnect();d.remove()}
 d.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b)return
  const op=b.dataset.do
  try{
   if(b.dataset.tab){
    if(dirty)push(cloneImage(view))
    tab=b.dataset.tab;sync();return
   }
   if(op==='close')return grid.hidden?d.close():toggle(false)
   if(op==='gallery')return toggle(true)
   if(op==='recent'||op==='all')return list(op==='recent')
   if(op==='upload')return grid.querySelector('input[multiple]').click()
   if(op==='capture')return capture()
   if(op==='stop')return stopCamera()
   if(op==='snap'&&video.videoWidth){
    const c=bitmap(video.videoWidth,video.videoHeight)
    c.getContext('2d').drawImage(video,0,0);stopCamera();add(c);list(false)
   }
   if(op==='undo'||op==='redo'){
    if(!dirty)index+=op==='undo'?-1:1
    sync()
   }
   if(['fx','fy','left','right'].includes(op))push(turn(image(),op==='left'?-90:op==='right'?90:0,op==='fx',op==='fy'))
   if(op==='crop'){
    if(!box)throw Error('Drag to select a crop first.')
    push(cropImage(view,box))
   }
   if(op==='auto'){
    const inputs=controls.querySelectorAll('input')
    const g=view.getContext('2d'),pixels=g.getImageData(0,0,view.width,view.height).data
    let total=0,count=0
    for(let i=0;i<pixels.length;i+=16)if(pixels[i+3]){total+=pixels[i]*.3+pixels[i+1]*.59+pixels[i+2]*.11;count++}
    inputs[0].value=Math.max(75,Math.min(145,17500/(total/count||175)))
    inputs[1].value=118;adjust()
   }
   if(op==='plus'||op==='minus'){zoom=Math.min(6,Math.max(.5,zoom*(op==='plus'?1.25:.8)));fit()}
   if(op==='copy'||op==='apply'){
    const c=tab==='crop'&&box?cropImage(view,box):cloneImage(view)
    if(op==='apply'){apply(c);d.close()}
    else{
     add(c)
     const link=document.createElement('a'),url=URL.createObjectURL(await png(c))
     link.href=url;link.download='edited-image.png';link.click()
     setTimeout(()=>URL.revokeObjectURL(url),30000);msg('PNG saved to your gallery and ready to download.')
    }
   }
  }catch(err){msg(err.message)}
 }
 d.showModal();resize.observe(stage);tab='flip';sync()
 return d
}

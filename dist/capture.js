import {bitmap,point,dragBox,cropImage,copyPNG,png} from './image-studio.js?v=3c592124a105'

// Remove only light paper in the rectangle the user selected.
export function clearPaper(data,threshold){
 for(let i=0;i<data.length;i+=4){
  const ink=Math.min(data[i],data[i+1],data[i+2])
  data[i+3]=Math.round(data[i+3]*Math.min(1,Math.max(0,(threshold-ink)/50)))
 }
}
export function captureTool(signature,zone,getEngine,tools,changed,report){
 const ui=document.createElement('section')
 ui.className='captureTool';ui.hidden=true
 const button=(id,label)=>`<button type="button" class="soft" data-act="${id}">${label}</button>`
 ui.innerHTML=`<div class="captureBar">${signature?
  button('prev','Previous')+'<span></span>'+button('next','Next')+button('reset','Reset'):
  button('draw','Draw')+'<input type="color" aria-label="Drawing color" value="#1a62d6"><input aria-label="Line thickness" type="range" min="1" max="30" value="4">'+button('undo','Undo')+button('redo','Redo')}</div>
 <p>${signature?'Drag around your own signature or one you have permission to use. This makes a PNG of the visible ink.':'Choose Draw, then drag on the image. The original stays unchanged.'}</p>
 <div class="captureZone"><canvas></canvas><i hidden></i></div>
 ${signature?`<div class="captureBar"><label><input type="checkbox" checked> Transparent background</label>
 <label>Paper threshold <input type="range" min="80" max="255" value="227"></label></div>
 <div class="sigPreview"><canvas hidden></canvas></div>${button('copy','Copy signature')}`:''}
 <small role="status"></small>`
 zone.after(ui)
 const $=q=>ui.querySelector(q),act=id=>$('[data-act="'+id+'"]')
 const c=$('canvas'),g=c.getContext('2d',{willReadFrequently:true}),preview=$('.sigPreview canvas'),rect=$('i')
 let session=0,request=0,page=0,count=0,source,engine,box,ready=false,strokes=[],cursor=0,drawing=false,original
 const message=t=>$('small').textContent=t
 function invalidate(){changed();message('')}
 function reset(){
  box=null;rect.hidden=true
  if(preview){preview.hidden=true;preview.width=1;act('copy').disabled=true}
  invalidate()
 }
 function update(){
  invalidate()
  preview.hidden=true;act('copy').disabled=true
  if(!box||box.w*c.width<2||box.h*c.height<2)return
  const crop=cropImage(c,box)
  preview.width=crop.width;preview.height=crop.height
  const ctx=preview.getContext('2d')
  ctx.drawImage(crop,0,0)
  if($('[type=checkbox]').checked){
   const pixels=ctx.getImageData(0,0,preview.width,preview.height)
   clearPaper(pixels.data,+$('[type=range]').value)
   ctx.putImageData(pixels,0,0)
  }
  preview.hidden=false;act('copy').disabled=false
 }
 function redraw(){
  invalidate()
  g.clearRect(0,0,c.width,c.height)
  g.drawImage(original,0,0)
  for(const {points,width,color} of strokes.slice(0,cursor)){
   g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.strokeStyle=color
   g.beginPath()
   for(const [x,y] of points)g.lineTo(x,y)
   g.stroke()
  }
  act('undo').disabled=!cursor;act('redo').disabled=cursor===strokes.length
 }
 if(signature){
  act('copy').onclick=async()=>{
   try{await copyPNG(preview);message('Signature copied.')}
   catch{message('Clipboard blocked. Save the PNG below.')}
  }
  act('reset').onclick=reset
  act('prev').onclick=()=>show(page-1)
  act('next').onclick=()=>show(page+1)
  $('[type=checkbox]').onchange=update
  $('[type=range]').oninput=update
  dragBox(c,rect,b=>{box=b;update()})
  c.style.touchAction='none'
 }else{
  act('draw').onclick=()=>{
   drawing=!drawing
   act('draw').setAttribute('aria-pressed',drawing)
   c.style.touchAction=drawing?'none':'auto';c.style.cursor=drawing?'crosshair':'default'
  }
  act('undo').onclick=()=>{if(cursor){cursor--;redraw()}}
  act('redo').onclick=()=>{if(cursor<strokes.length){cursor++;redraw()}}
  c.onpointerdown=e=>{
   if(!ready||!drawing||!e.isPrimary||e.button)return
   c.setPointerCapture(e.pointerId)
   const xy=ev=>point(c,ev).map((v,i)=>v*(i?c.height:c.width))
   const [x,y]=xy(e),points=[[x,y],[x+.01,y]]
   strokes.splice(cursor++)
   strokes.push({points,color:$('[type=color]').value,width:+$('[type=range]').value*c.width/c.clientWidth})
   c.onpointermove=ev=>{points.push(xy(ev));redraw()}
   c.onpointerup=c.onpointercancel=ev=>{
    c.onpointermove(ev);c.onpointermove=c.onpointerup=c.onpointercancel=null
   }
  }
 }
 async function show(index){
  if(index<0||index>=count)return
  const token=++request
  reset();ready=false;message('Opening page…')
  try{
   const im=await engine.readPDF(source,async doc=>{
    count=doc.numPages
    const {width,height}=(await doc.getPage(index+1)).getViewport({scale:1})
    return engine.render(doc,index+1,Math.min(200,72*Math.sqrt(8000000/(width*height)),72*8192/Math.max(width,height)))
   })
   if(token!==request)return
   page=index;c.width=im.width;c.height=im.height;g.drawImage(im,0,0);im.width=0
   message('');ready=true
   $('span').textContent=(page+1)+' / '+count
   act('prev').disabled=page===0;act('next').disabled=page+1===count
  }catch(e){if(token===request)report(e)}
 }
 async function load(file){
  const id=++session
  request++;ready=false;ui.hidden=!file
  original?.close();original=null;source=null;cursor=0;strokes=[];count=0;c.width=c.height=1;reset()
  if(!file)return
  message('Opening file…')
  try{
   const ext=file.name.split('.').pop().toLowerCase()
   if(signature&&['docx','pptx','xlsx','pdf'].includes(ext)){
    const lib=await getEngine()
    if(id!==session)return
    const pdf=ext==='pdf'?file:ext==='xlsx'?new Blob([await lib.workbookPDF(await lib.printSheets(file))],{type:'application/pdf'}):await lib.browserJob(tools[ext+'2pdf'],[file])
    if(id!==session)return
    source=pdf;engine=lib;count=1;await show(0);return
   }
   const im=await createImageBitmap(file)
   if(id!==session){im.close();return}
   if(im.width*im.height>32000000||Math.max(im.width,im.height)>16000){im.close();throw Error('Choose a smaller image.')}
   original=im;c.width=im.width;c.height=im.height
   if(signature){
    $('span').textContent='1 / 1';act('prev').disabled=act('next').disabled=true
    g.drawImage(im,0,0)
   }else redraw()
   ready=true;message('')
  }catch(e){if(id===session){ui.hidden=true;report(e)}}
 }
 return {load,dispose(){session++;request++;original?.close();ui.remove()},
  async output(opts){
   if(!ready)throw Error('Wait for the preview to finish loading.')
   if(signature&&preview.hidden)throw Error('Select your signature first.')
   let out=signature?preview:c
   if(!signature&&+opts.zoom!==100){
    const k=+opts.zoom/100
    if(c.width*c.height*k*k>32000000||Math.max(c.width,c.height)*k>16000)throw Error('Choose a smaller zoom.')
    out=bitmap(c.width*k,c.height*k);out.getContext('2d').drawImage(c,0,0,out.width,out.height)
   }
   return new File([await png(out)],signature?'signature.png':'image.png',{type:'image/png'})
  }}
}

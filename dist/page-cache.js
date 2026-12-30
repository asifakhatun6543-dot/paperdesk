// Inspect the source before OCR or edits. Read bounded strips, stopping at
// the first visible pixel. A transparent surface also looks white on paper.
function emptySurface(canvas){
 const g=canvas.getContext?.('2d')
 if(!g?.getImageData)return false
 const {width,height}=canvas
 for(let y=0;y<height;y+=64){
  let data
  try{data=g.getImageData(0,y,width,Math.min(64,height-y)).data}
  catch{return false} // Canvas privacy settings can prevent pixel reads.
  for(let p=0;p<data.length;p+=4){
   if(data[p+3]>0&&(data[p]<250||data[p+1]<250||data[p+2]<250))return false
  }
 }
 return true
}

// The lightweight model (including OCR) lives as long as the file. Pixels
// have a separate budget, so an evicted page never needs to be scanned again.
export function pageCache(s,{readPDF,pageModel,pdfSurface},editing,budget=14000000){
 const entries=new Map(),requests=new Map(),compatible=new Set()
 let pixels=0
 // pdfSurface only suppresses original text runs. Edited text and annotations
 // are composited separately, even when we reuse an existing background.
 function key(model,values){
  return model.items.filter(r=>values[r.key]).map(r=>r.key).join(',')
 }
 function peek(i,values){
  const item=entries.get(i)
  if(!item||item.code!==key(item.model,values))return
  entries.delete(i);entries.set(i,item)
  return item
 }
 function remember(i,item){
  pixels+=item.pixels-(entries.get(i)?.pixels||0)
  entries.delete(i);entries.set(i,item)
  while(entries.size>1&&pixels>budget){
   const first=entries.keys().next().value
   pixels-=entries.get(first).pixels
   entries.delete(first)
  }
 }
 function drop(i,item){
  if(!item||entries.get(i)!==item)return
  pixels-=item.pixels
  entries.delete(i)
 }
 // Background selection preparation and nearby previews must share one
 // model, otherwise a later render can replace the recognized text.
 const preparing=new Map()
 function inspect(doc,i){
  if(s.models.has(i))return s.models.get(i)
  if(!preparing.has(i)){
   const work=Promise.resolve().then(()=>pageModel(doc,i,editing)).then(model=>{
    s.models.set(i,model)
    return model
   }).finally(()=>preparing.delete(i))
   preparing.set(i,work)
  }
  return preparing.get(i)
 }
 async function render(doc,i,values,safe=false){
  const model=await inspect(doc,i)
  // Long receipts can exceed the canvas edge limit even when their area is small.
  const scale=Math.min(2.25,8192/Math.max(model.w,model.h),Math.sqrt(14000000/(model.w*model.h)))
  const code=key(model,values)
  const software=d=>pdfSurface(d,model,values,Math.min(1.5,scale*.7),true)
  let base
  if(safe)base=await software(doc)
  else{
   try{
    base=await pdfSurface(doc,model,values,scale)
    if(base.getContext?.('2d')?.isContextLost?.())throw Error('Preview canvas unavailable.')
   }catch{
    base=await pdfSurface(doc,model,values,scale/2,true)
   }
   // A decoder can finish successfully with white pixels. Never bring back
   // intentionally erased text or reject a genuinely blank sheet.
   if(!code&&(model.items.length||model.hasScanImage||model.graphics?.length)&&emptySurface(base)){
    const alternate=await readPDF(s.file,software,undefined,true).catch(()=>null)
    if(alternate&&!emptySurface(alternate)){
     compatible.add(i)
     base=alternate
    }
   }
  }
  if(base.getContext?.('2d')?.isContextLost?.())throw Error('Could not draw this page. Close other tabs and try again.')
  const item={model,base,code,pixels:base.width*base.height}
  remember(i,item)
  base.addEventListener?.('contextlost',()=>drop(i,item),{once:true})
  return item
 }
 async function get(i,values,doc){
  const cached=peek(i,values)
  if(cached)return cached
  if(requests.has(i)){
   const item=await requests.get(i)
   if(item.code===key(item.model,values))return item
   return get(i,values,doc)
  }
  const safe=compatible.has(i)
  const work=doc&&!safe?render(doc,i,values):readPDF(s.file,d=>render(d,i,values,safe),undefined,safe)
  requests.set(i,work)
  try{return await work}finally{requests.delete(i)}
 }
 async function reload(i,values){
  if(requests.has(i))await requests.get(i).catch(()=>{})
  const previous=entries.get(i),wasCompatible=compatible.has(i)
  drop(i,previous)
  compatible.add(i)
  try{return await get(i,values)}
  catch(error){
   if(!wasCompatible)compatible.delete(i)
   if(previous)remember(i,previous)
   throw error
  }
 }
 return {get,peek,reload,inspect}
}

// Work in the unrotated page coordinate space for both the image and its hits.
export function previewLayer(item,angle,values,activeMarks,drawMarks){
 const {model,base}=item,{w,h}=model
 const layer=document.createElement('span')
 layer.className='previewLayer'
 const sideways=angle%180!==0
 Object.assign(layer.style,{width:(sideways?w/h:1)*100+'%',height:(sideways?h/w:1)*100+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)'})
 const marks=activeMarks(model,values)
 let image=base
 if(marks.length){
  image=document.createElement('canvas');image.width=base.width;image.height=base.height
  const ctx=image.getContext('2d')
  ctx.drawImage(base,0,0);ctx.scale(image.width/w,image.height/h);drawMarks(ctx,marks)
 }
 layer.append(image)
 for(const r of model.items){
  if(values[r.key]?.removed)continue
  const a={...r,...values[r.key]}
  const hit=document.createElement('span')
  hit.dataset.previewKey=r.key
  hit.className='pdfHit'+(r.scan?' recognized':'')+(values[r.key]?' revised':'')
  if(r.scan?.cellId!=null)hit.dataset.cell=r.scan.cellId
  hit.title=a.text||'Edit empty text'
  const box=hitBounds(a,r)
  Object.assign(hit.style,{left:box.x*100/w+'%',top:box.y*100/h+'%',width:box.w*100/w+'%',height:box.h*100/h+'%'})
  if(a.angle)hit.style.transform="rotate("+a.angle+"deg)"
  layer.append(hit)
 }
 return layer
}

export function hitBounds(a,r){
 return {x:a.x,y:a.baseline-(r.scan?r.h:a.size*.94),w:Math.max(2,a.w||r.w),h:r.scan?r.h:a.size*1.2*(a.text?.split('\n').length||1)}
}

// The lightweight model (including OCR) lives as long as the file. Pixels
// have a separate budget, so an evicted page never needs to be scanned again.
export function pageCache(s,{readPDF,pageModel,pdfSurface},editing,budget=14000000){
 const entries=new Map(),requests=new Map()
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
 async function render(doc,i,values){
  const model=s.models.get(i)||await pageModel(doc,i,editing)
  s.models.set(i,model)
  // Long receipts can exceed the canvas edge limit even when their area is small.
  const scale=Math.min(2.25,8192/Math.max(model.w,model.h),Math.sqrt(14000000/(model.w*model.h)))
  let base
  try{
   base=await pdfSurface(doc,model,values,scale)
   if(base.getContext?.('2d')?.isContextLost?.())throw Error('Preview canvas unavailable.')
  }catch{
   // Retry once with a smaller backing store on memory-constrained devices.
   // Page dimensions and all text coordinates stay in document units.
   base=await pdfSurface(doc,model,values,scale/2)
   if(base.getContext?.('2d')?.isContextLost?.())throw Error('Could not draw this page. Close other tabs and try again.')
  }
  const item={model,base,code:key(model,values),pixels:base.width*base.height}
  remember(i,item)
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
  const work=doc?render(doc,i,values):readPDF(s.file,d=>render(d,i,values))
  requests.set(i,work)
  try{return await work}finally{requests.delete(i)}
 }
 return {get,peek}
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

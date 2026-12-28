// Local PDF utilities. Preview and export use the same page transforms.
const requireValue=(ok,message)=>{if(!ok)throw Error(message)}
const email=/[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}\b/gi
const unique=values=>Array.from(new Map(values.map(v=>[v.toLowerCase(),v])).values())
const stamp=ms=>new Date(ms).toISOString().slice(11,23).replace('.',',')
const timing=/^(\d{2}):([0-5]\d):([0-5]\d)[,.](\d{3})\s*-->\s*(\d{2}):([0-5]\d):([0-5]\d)[,.](\d{3})$/
const time=(parts,i)=>((+parts[i]*60+ +parts[i+1])*60+ +parts[i+2])*1000+ +parts[i+3]
export function subtitles(text,seconds,validate=false){
 const lines=text.replace(/\r/g,'').trim().split('\n').map(s=>s.trim())
 const cues=[]
 if(validate||text.includes('-->')){
  let last=-1,cue
  for(let i=0;i<lines.length;i++){
   const line=lines[i]
   if(!line||(/^\d+$/.test(line)&&timing.test(lines[i+1])))continue
   const parts=line.match(timing)
   if(parts){
    const start=time(parts,1),end=time(parts,5)
    requireValue(start>=last&&end>start,'Check the start and end times of cue '+(cues.length+1)+'.')
    cue={times:line.replaceAll('.',','),body:[]}
    cues.push(cue);last=start
   }else{
    requireValue(cue&&!line.includes('-->'),'Use HH:MM:SS,mmm --> HH:MM:SS,mmm before each caption.')
    cue.body.push(line)
   }
  }
 }else{
  for(const line of lines.filter(Boolean)){
   let body=''
   const add=()=>{
    const start=cues.length*seconds*1000,end=start+seconds*1000
    requireValue(end<86400000,'Choose a shorter transcript or shorter cue duration.')
    cues.push({times:stamp(start)+' --> '+stamp(end),body:[body]})
    body=''
   }
   for(const word of line.split(/\s+/)){
    if(body&&body.length+word.length>75)add()
    body+=(body?' ':'')+word
   }
   if(body)add()
  }
 }
 requireValue(cues.length&&cues.every(c=>c.body.length),'Add text to every caption before saving.')
 return cues.map(({times,body},i)=>[i+1,times,...body].join('\n')).join('\n\n')+'\n'
}
async function extract(doc,{pageList},o){
 const lines=[]
 for(const i of new Set(pageList(o.pages,doc.numPages))){
  const page=await doc.getPage(i+1)
  try{
   const {items}=await page.getTextContent()
   let text='',prev
   for(const item of items){
    if(!item.str)continue
    if(prev){
     const gap=item.transform[4]-prev.transform[4]-prev.width
     if(prev.hasEOL||Math.abs(item.transform[5]-prev.transform[5])>3)text+='\n'
     else if(gap>Math.max(1,item.height*.15))text+=' '
    }
    text+=item.str;prev=item
   }
   if(text.trim())lines.push(text.trim())
  }finally{page.cleanup()}
 }
 requireValue(lines.length,'No selectable text found. Run OCR on scanned pages first.')
 return lines.join('\n')
}
function border(o,w,h){
 const edge=o.inset+o.weight/2
 requireValue(2*(o.inset+o.weight)<Math.min(w,h),'Reduce the inset or line thickness for this page.')
 return {x:edge,y:edge,width:w-edge*2,height:h-edge*2,borderWidth:o.weight}
}
function transform(id,c,o,w,h){
 const ctx=c.getContext('2d'),W=c.width,H=c.height
 if(id==='pdf-border-maker'){
  const b=border(o,w,h)
  ctx.scale(W/w,H/h);ctx.strokeStyle=o.color;ctx.lineWidth=o.weight
  ctx.strokeRect(b.x,b.y,b.width,b.height)
 }else if(id==='mirror-pdf'){
  if(o.axis==='Left to right')ctx.setTransform(-1,0,0,1,W,0)
  else ctx.setTransform(1,0,0,-1,0,H)
  ctx.drawImage(c,0,0)
 }else{
  const pixels=ctx.getImageData(0,0,W,H),a=pixels.data
  if(id==='pdf-brightness-contrast'){
   const gain=(100+o.contrast)/(100-o.contrast),offset=127.5*(1-gain)+2.55*o.brightness
   for(let i=0;i<a.length;i+=4)for(let j=i;j<i+3;j++)a[j]=a[j]*gain+offset
  }else{
   // Estimate the paper colour from distributed samples. Preserve saturated ink.
   let dark=0,total=0
   for(let i=0;i<a.length;i+=4*Math.max(1,Math.floor(W*H/5000))){
    if(a[i]+a[i+1]+a[i+2]<384)dark++
    total++
   }
   const invert=o.paperTone==='Dark'||(o.paperTone==='Auto'&&dark>total/2)
   for(let i=0;i<a.length;i+=4){
    const r=a[i],g=a[i+1],b=a[i+2]
    if(o.ink==='Keep color'&&Math.max(r,g,b)-Math.min(r,g,b)>65)continue
    let l=.299*r+.587*g+.114*b
    if(invert)l=255-l
    const blend=Math.min(1,Math.max(0,(l-o.threshold+36)/36))
    for(let j=i;j<i+3;j++)a[j]=(invert?255-a[j]:a[j])*(1-blend)+255*blend
   }
  }
  ctx.putImageData(pixels,0,0)
 }
 return c
}
export async function runPDF(t,f,o,action,api){
 const {readPDF,render,pageList,insertPage}=api
 const review=action==='review',id=t.id
 const save=(data,ext,type)=>new File([data],f.name.replace(/\.pdf$/i,'')+'-'+id+'.'+ext,{type})
 if(t.pdfKit==='text'){
  const raw=o.reviewText??await readPDF(f,d=>extract(d,api,o))
  if(id==='pdf-to-srt'){
   const text=subtitles(raw,o.seconds,o.reviewText!=null)
   return review?{text,note:raw.includes('-->')?'Check the extracted timestamps.':'Estimated times. Adjust them to match your recording.'}:save(text,'srt','application/x-subrip')
  }
  const list=unique(raw.match(email)||[])
  requireValue(list.length,'No email addresses found. Try another page range or run OCR first.')
  if(review)return {text:list.join('\n'),note:list.length+' unique addresses. Edit one per line.'}
  if(o.reviewText!=null)for(const line of raw.split('\n').map(s=>s.trim()).filter(Boolean))requireValue(line.match(email)?.[0]===line,'Check each address. Use one per line.')
  if(o.format==='CSV')return save(['Email',...list.map(s=>/^[+\-=@]/.test(s)?"'"+s:s)].join('\r\n'),'csv','text/csv')
  return save(list.join('\n'),'txt','text/plain')
 }
 const {PDFDocument,rgb}=window.PDFLib
 const bytes=await readPDF(f,async doc=>{
  const count=doc.numPages,selected=new Set(pageList(o.pages,count))
  async function paint(i){
   const {width:w,height:h}=(await doc.getPage(i+1)).getViewport({scale:1})
   const dpi=Math.min(review?96:144,72*Math.sqrt(12000000/(w*h)),72*8192/Math.max(w,h))
   const c=await render(doc,i+1,dpi)
   if(!o.original&&selected.has(i))transform(id,c,o,w,h)
   return {canvas:c,w,h,count,included:selected.has(i)}
  }
  if(review)return paint(o.previewPage||0)
  const pdf=await PDFDocument.load(await f.arrayBuffer())
  if(id==='pdf-border-maker'){
   const color=rgb(...o.color.slice(1).match(/../g).map(x=>parseInt(x,16)/255))
   for(const index of selected){
    const p=pdf.getPage(index),box=p.getCropBox(),b=border(o,box.width,box.height)
    p.drawRectangle({...b,x:box.x+b.x,y:box.y+b.y,borderColor:color})
   }
   return pdf.save()
  }
  const out=await PDFDocument.create(),keep=pdf.getPageIndices().filter(i=>!selected.has(i))
  const originals=await out.copyPages(pdf,keep)
  for(let i=0;i<count;i++){
   if(!selected.has(i)){out.addPage(originals.shift());continue}
   const {canvas,w,h}=await paint(i)
   try{await insertPage(out,canvas,w,h,.96)}finally{canvas.width=canvas.height=0}
  }
  return out.save()
 })
 return review?bytes:save(bytes,'pdf','application/pdf')
}

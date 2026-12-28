// The draft contains page references and rotations. Source files and the
// editor's undo stack are untouched until Apply.
export function reorder(list,ids,to){
 const rest=list.filter(p=>!ids.has(p.id))
 const moving=list.filter(p=>ids.has(p.id))
 rest.splice(Math.max(0,Math.min(rest.length,to)),0,...moving)
 return rest
}
export function stepPages(list,ids,dir){
 const result=[...list]
 if(dir===1)result.reverse()
 for(let i=1;i<result.length;i++){
  if(ids.has(result[i].id)&&!ids.has(result[i-1].id)){
   const temp=result[i];result[i]=result[i-1];result[i-1]=temp
  }
 }
 return dir===1?result.reverse():result
}
export async function assemble(pages,name){
 const {PDFDocument,degrees}=window.PDFLib
 const out=await PDFDocument.create(),sources=new Map()
 for(const ref of pages){
  let page
  if(ref.file){
   if(!sources.has(ref.file))sources.set(ref.file,await PDFDocument.load(await ref.file.arrayBuffer()))
   ;[page]=await out.copyPages(sources.get(ref.file),[ref.page])
   out.addPage(page)
  }else page=out.addPage([ref.w,ref.h])
  page.setRotation(degrees((page.getRotation().angle+ref.rotation)%360))
 }
 return new File([await out.save()],name,{type:'application/pdf'})
}

export async function organize({dialog,ic,esc,source,asPdf,replaceFile,readPDF,render,download,active,s,alive,rotate,turn,nativeOrder}){
 const d=dialog('organizer','Organize pages')
 const commands=[['undo','undo','Undo'],['redo','redo','Redo'],['rotate','redo','Rotate'],['duplicate','pages','Duplicate'],['to','order','Move to'],['left','back','Move left'],['right','arrow','Move right'],['delete','delete','Delete']]
 const heading=s.kind==='pptx'?'slides':s.kind==='xlsx'?'worksheets':'pages'
 d.innerHTML=`<div class="orgHead"><strong>Organize ${heading}</strong><button data-close aria-label="Close organizer">${ic('close')}</button></div>
 <div class="orgTools">${commands.map(([id,icon,title],i)=>`<button data-op="${id}" title="${title}" aria-label="${title}">${ic(icon,16)}${i>1?title:''}</button>`).join('')}
 <label><input type="checkbox">Select all</label><button data-op="split">✂ Split pages</button></div>
 <div class="orgMove" hidden>Move selection to position <input type="number" min="1" value="1" aria-label="New position"><button data-op="go">Move</button></div>
 <div class="orgGrid"></div><input type="file" multiple accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.webp" hidden>
 <div class="orgFoot"><span role="status"></span><button data-close>Cancel</button><button data-op="apply" class="accent">Apply</button></div>`
 const $=sel=>d.querySelector(sel),grid=$('.orgGrid'),status=$('[role=status]'),all=$('input[type=checkbox]'),upload=$('[type=file]'),to=$('.orgMove input')
 let serial=0,steps=[],pos=-1,pages=[],chosen=new Set(),last,drag,locked=false,pdf,canNative
 const splitIcon='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="5" cy="5" r="3"/><circle cx="5" cy="15" r="3"/><path d="m7 7 10 10M7 13 17 3"/></svg>'
 async function inspect(file,label){
  return readPDF(file,async doc=>{
   const result=[]
   if(doc.numPages+pages.length>100)throw Error('Keep up to 100 pages.')
   for(let i=0;i<doc.numPages;i++){
    if(!d.open)break
    const {width:w,height:h}=(await doc.getPage(i+1)).getViewport({scale:1})
    const c=await render(doc,i+1,72*250/Math.max(w,h))
    result.push({file,label,page:i,w,h,img:c.toDataURL('image/jpeg',.86),rotation:0,id:++serial})
    c.width=0
   }
   return result
  })
 }
 // A visible sheet can occupy several PDF pages. Hidden sheets have none.
 const sheets=[]
 const sourceIndex=i=>s.kind==='docx'?0:(sheets[i]??i)
 function turnsOnly(){
  return pos>0&&pages.length===steps[0].length&&pages.every((p,i)=>p.file===pdf&&p.page===i)
   &&pages.every((p,i)=>!i||sourceIndex(i)!==sourceIndex(i-1)||p.rotation===pages[i-1].rotation)
 }
 function nativePossible(){
  return canNative&&pages.length===steps[0]?.length&&new Set(pages.map(p=>p.id)).size===pages.length&&pages.every(p=>p.file===pdf&&!p.rotation&&steps[0].includes(p))
 }
 function sync(){
  const count=chosen.size,end=pages.at(-1)
  all.checked=!!count&&count===pages.length;all.indeterminate=!!count&&!all.checked
  all.disabled=locked
  const disabled={undo:pos<=0,redo:pos>=steps.length-1,delete:count===pages.length,duplicate:count+pages.length>100,apply:pos<=0,split:!pages.length,
   left:!pages.some((p,i)=>i&&chosen.has(p.id)&&!chosen.has(pages[i-1].id)),
   right:!pages.some((p,i)=>p!==end&&chosen.has(p.id)&&!chosen.has(pages[i+1].id))}
  for(const b of d.querySelectorAll('[data-op]')){
   const op=b.dataset.op
   b.disabled=locked||!!disabled[op]||(!count&&!['undo','redo','apply','split'].includes(op))
  }
  to.max=Math.max(1,pages.length-count+1)
  for(const b of grid.querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',String(chosen.has(+b.dataset.id)))
  const copy=s.kind!=='pdf'&&!nativePossible()&&!turnsOnly()
  $('[data-op=apply]').textContent=copy?'Apply as PDF':'Apply'
  status.textContent=locked?'Preparing pages…':count+' selected · '+pages.length+' pages'+(copy?' · Saves a PDF copy':'')
 }
 function paint(){
  $('.orgMove').hidden=true
  grid.innerHTML=pages.map((p,i)=>`<div class="orgCell">
   <button class="orgThumb" draggable="true" data-id="${p.id}" aria-label="Page ${i+1}" title="${esc(p.label)}">
   <span>${p.img?'<img draggable="false" src="'+p.img+'" alt="" style="transform:rotate('+p.rotation+'deg) scale('+(p.rotation%180 ? .72 : 1)+')">':''}<b>${i+1}</b></span>
   <small>${esc(p.label)}</small></button>
   <div class="orgGap ${p.cut?'cut':''}"><button data-plus="${i}" aria-label="Insert blank page after ${i+1}" title="Add blank page">${ic('add',15)}</button>${i<pages.length-1?`<button data-cut="${i}" title="Split after page ${i+1}" aria-pressed="${!!p.cut}">${splitIcon}</button>`:''}</div></div>`).join('')+
   '<button class="orgUpload">Add PDF, document, spreadsheet or image<strong>Upload</strong></button>'
  sync()
 }
 function update(next,ids=[]){
  if(next.length>100)throw Error('Keep up to 100 pages.')
  if(!next.length)throw Error('Keep at least one page.')
  steps.splice(pos+1);steps.push(next)
  if(steps.length>101)steps.shift()
  pos=steps.length-1;pages=next;chosen=new Set(ids);paint()
 }
 async function run(fn){
  if(locked)return
  locked=true;sync()
  let message=''
  try{message=await fn()||''}
  catch(err){message=err.message||'Cannot process these pages.'}
  finally{locked=false;sync();if(message)status.textContent=message}
 }
 function select(id,extend){
  if(extend&&pages.some(p=>p.id===last)){
   const a=pages.findIndex(p=>p.id===last),b=pages.findIndex(p=>p.id===id)
   for(const p of pages.slice(Math.min(a,b),Math.max(a,b)+1))chosen.add(p.id)
  }else if(chosen.has(id))chosen.delete(id)
  else chosen.add(id)
  last=id;sync()
 }
 all.onchange=()=>{chosen=new Set(all.checked?pages.map(p=>p.id):[]);sync()}
 grid.onclick=e=>{
  if(locked)return
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.id)return select(+b.dataset.id,e.shiftKey)
  if(b.dataset.plus!=null){
   if(pages.length>=100){status.textContent='Keep up to 100 pages.';return}
   const i=+b.dataset.plus,item=pages[i],next=[...pages]
   const [w,h]=item.rotation%180?[item.h,item.w]:[item.w,item.h]
   const id=++serial
   next.splice(i+1,0,{w,h,id,rotation:0,label:'Blank page'});update(next,[id])
  }else if(b.dataset.cut!=null){
   const i=+b.dataset.cut
   update(pages.map((p,j)=>j===i?{...p,cut:!p.cut}:p),chosen)
   status.textContent='Use Split pages to download the sections.'
  }else if(b.matches('.orgUpload'))upload.click()
 }
 grid.ondragstart=e=>{
  const b=e.target.closest('[data-id]')
  if(!b||locked)return e.preventDefault()
  drag=+b.dataset.id
  if(!chosen.has(drag))chosen=new Set([drag])
  e.dataTransfer.setData('text/plain',String(drag));sync()
 }
 grid.ondragover=e=>{if(drag)e.preventDefault()}
 grid.ondragend=()=>{drag=null}
 grid.ondrop=e=>{
  e.preventDefault();if(!drag||locked)return
  drag=null
  const target=e.target.closest('[data-id]')
  const n=target?pages.findIndex(p=>p.id===+target.dataset.id):pages.length
  const at=n+(target&&e.clientX>target.getBoundingClientRect().left+target.offsetWidth/2?1:0)
  update(reorder(pages,chosen,pages.slice(0,at).filter(p=>!chosen.has(p.id)).length),chosen)
 }
 upload.onchange=()=>run(async()=>{
  const added=[],files=[...upload.files];upload.value=''
  for(const f of files)added.push(...await inspect(await asPdf(f),f.name))
  if(added.length)update([...pages,...added],added.map(p=>p.id))
 })
 async function split(){
  const zip=new JSZip(),cuts=pages.slice(0,-1).some(p=>p.cut)
  let section=[],n=0
  for(const [i,p] of pages.entries()){
   section.push(p)
   if(!cuts||p.cut||i===pages.length-1){
    const name='Part-'+String(++n).padStart(2,'0')+'.pdf'
    zip.file(name,await (await assemble(section,name)).arrayBuffer())
    section=[]
   }
  }
  const blob=await zip.generateAsync({type:'blob'})
  if(alive()&&d.open)download(blob,pdf.name.replace(/\.pdf$/i,'')+'-split.zip',false)
  return n+' PDF files in ZIP'
 }
 function command(op){
  if(locked)return
  const ids=[...chosen],has=p=>chosen.has(p.id)
  if(op==='undo'||op==='redo'){
   pos+=op==='undo'?-1:1;pages=steps[pos];chosen.clear();paint()
  }else if(op==='rotate')update(pages.map(p=>has(p)?{...p,rotation:(p.rotation+90)%360}:p),ids)
  else if(op==='duplicate'){
   const copies=[]
   update(pages.flatMap(p=>{if(!has(p))return [p];copies.push(++serial);return [p,{...p,id:serial,cut:false}]}),copies)
  }else if(op==='delete')update(pages.filter(p=>!has(p)))
  else if(op==='left'||op==='right')update(stepPages(pages,chosen,op==='left'?-1:1),ids)
  else if(op==='to'){$('.orgMove').hidden=false;to.focus();to.select()}
  else if(op==='go'){if(to.reportValidity()&&to.value)update(reorder(pages,chosen,+to.value-1),ids)}
  else if(op==='split')run(split)
  else if(op==='apply')run(async()=>{
   if(turnsOnly()){
    await rotate(Object.fromEntries(pages.map((p,i)=>[sourceIndex(i),p.rotation])))
    d.close()
    return
   }
   const native=nativePossible()
   const result=native?await nativeOrder(pages.map(p=>p.page)):await assemble(pages,pdf.name)
   const target=Math.max(0,pages.findIndex(p=>has(p)||(!chosen.size&&p.page===active)))
   const turns=native?Object.fromEntries(pages.map((p,i)=>[sourceIndex(i),turn(sourceIndex(p.page))])):{}
   if(d.open&&alive())await replaceFile(result,native?sourceIndex(target):target,undefined,native?s.kind:'pdf',turns)
  })
 }
 for(const b of d.querySelectorAll('[data-op]'))b.onclick=()=>command(b.dataset.op)
 to.onkeydown=e=>{if(e.key==='Enter')command('go')}
 d.onkeydown=e=>{
  if(e.target===to)return
  const key=e.key.toLowerCase()
  const op=key==='delete'?'delete':(e.metaKey||e.ctrlKey)&&key==='z'?(e.shiftKey?'redo':'undo'):null
  if(op){e.preventDefault();$('[data-op='+op+']').click()}
 }
 await run(async()=>{
  pdf=await asPdf(source,sheets)
  const initial=await inspect(pdf,source.name)
  canNative=nativeOrder&&await nativeOrder(null,initial.length)
  if(d.open&&initial.length)update(initial)
 })
}

// Reorder Office parts without changing their IDs or relinking media. Word
// only has stable page boundaries at explicit page breaks, not at soft wraps.
export function officeOrder(file,kind){
 let zip,path,xml,parts,applyOrder
 return async (indices,count)=>{
  if(!indices){
   path=({docx:'word/document.xml',pptx:'ppt/presentation.xml',xlsx:'xl/workbook.xml'})[kind]
   if(!path)return false
   zip=await JSZip.loadAsync(await file.arrayBuffer())
   xml=new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml')
   const get=(node,tag)=>Array.from(node.getElementsByTagNameNS('*',tag))
   if(kind==='docx'){
    const body=get(xml,'body')[0],groups=[[]],breaks=[]
    if(!body)return false
    const sect=Array.from(body.children).find(x=>x.localName==='sectPr')
    for(const el of body.children){
     if(el===sect)continue
     const br=get(el,'br').filter(n=>n.getAttribute('w:type')==='page')
     if(br.length){
      if(br.length!==1||el.localName!=='p'||get(el,'t').some(n=>n.textContent)||get(el,'drawing').length)return false
      breaks.push(el);groups.push([])
     }else groups.at(-1).push(el)
    }
    if(groups.length!==count)return false
    applyOrder=order=>{
     const result=[]
     order.forEach((i,n)=>{if(n)result.push(breaks[n-1]);result.push(...groups[i])})
     if(sect)result.push(sect)
     body.replaceChildren(...result)
    }
   }else{
    const list=get(xml,kind==='pptx'?'sldIdLst':'sheets')[0]
    if(!list)return false
    parts=Array.from(list.children)
    const visible=parts.filter(p=>!['hidden','veryHidden'].includes(p.getAttribute('state')))
    if(visible.length!==count)return false
    applyOrder=order=>{
     let i=0
     const arranged=parts.map(p=>visible.includes(p)?visible[order[i++]]:p)
     if(kind==='xlsx'){
      for(const [tag,key] of [['definedName','localSheetId'],['workbookView','activeTab'],['workbookView','firstSheet']]){
       for(const el of get(xml,tag))if(el.hasAttribute(key)){
        const index=arranged.indexOf(parts[Number(el.getAttribute(key))])
        if(index>=0)el.setAttribute(key,index)
       }
      }
     }
     list.replaceChildren(...arranged)
    }
   }
   return true
  }
  applyOrder(indices)
  zip.file(path,new XMLSerializer().serializeToString(xml))
  return new File([await zip.generateAsync({type:'blob',compression:'DEFLATE'})],file.name,{type:file.type})
 }
}

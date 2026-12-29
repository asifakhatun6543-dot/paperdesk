import {orientLayer,turnedCanvas} from './turns.js?v=17237e8e60a6'
import {organize,officeOrder} from './organize.js?v=085c65409453'
import {changePages,pageRange} from './page-actions.js?v=e24ab006e353'
import {cropPanel,finishPanel} from './editor-panels.js?v=44611ac68dbb'

const waitMessage='<strong>Working on it…</strong><small>Please wait</small>'

// Only long-running document actions should interrupt the canvas. Scrolling,
// navigation, opening a panel and background OCR never start this timer.
export function editorProgress(root){
 const jobs=new Set()
 const overlay=document.createElement('div')
 overlay.className='editorProgress'
 overlay.setAttribute('role','status')
 overlay.setAttribute('aria-atomic','true')
 overlay.innerHTML='<div class="editorDesk waitDesk">'+waitMessage+'</div>'
 let timer
 function reset(){
  clearTimeout(timer);jobs.clear();overlay.remove()
 }
 function start(){
  const canvas=root.querySelector('.canvasFrame')
  if(!canvas)return ()=>{}
  const job=Symbol()
  jobs.add(job)
  if(jobs.size===1)timer=setTimeout(()=>{
   if(jobs.size&&canvas.isConnected)canvas.append(overlay)
  },300)
  return ()=>{if(jobs.delete(job)&&!jobs.size)reset()}
 }
 async function run(work){
  const finish=start()
  try{return await work()}finally{finish()}
 }
 return {start,run,reset}
}

export function desktopEditor({root,progress,s,tools,ic,esc,fmt,move,paint,select,changes,makePreview,apply,open,currentFile,turn,rotateFile,rotate,replaceFile,scale,save,exported,printDocument,readPDF,render,browserJob,printSheets}){
 const $=id=>root.querySelector('#'+id),surface=$('surface'),paper=$('paper')
 let rail=root.querySelector('.rail')
 const controller=new AbortController(),{signal}=controller,alive=()=>!signal.aborted
 const nodes=[]
 function make(tag,cls,html=''){
  const node=document.createElement(tag);node.className=cls;node.innerHTML=html;nodes.push(node);return node
 }
 const button=(id,title,icon)=>`<button type="button" id="${id}" title="${title}" aria-label="${title}">${icon}</button>`
 const cropIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v13a2 2 0 0 0 2 2h13M3 6h10m5 5v10M12 12l9-9m-5 0h5v5"/></svg>'
 const dots='<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><circle cx="9" cy="3" r="1.5"/><circle cx="9" cy="9" r="1.5"/><circle cx="9" cy="15" r="1.5"/></svg>'
 const chevron='<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 root.classList.add('wideEdit')
 const frame=make('div','canvasFrame')
 surface.before(frame);frame.append(surface)
 const done=make('button','doneButton','Done')
 done.id='finishEdit';$('export').after(done)
 const pages=make('button','manageButton',ic('pages',17)+'Pages')
 pages.id='managePages';$('undo').before(pages)
 const dock=make('div','pageDock',button('pageUp','Previous page',chevron)+
  '<input id="pageJump" aria-label="Page number" inputmode="numeric" size="2"><span>/ '+s.count+'</span>'+
  button('pageDown','Next page',chevron)+'<i></i>')
 const scaleBox=root.querySelector('.scale')
 dock.append(scaleBox);frame.append(dock)
 $('fit').insertAdjacentHTML('beforeend','<span>Fit</span>')
 const commands=root.querySelector('.commands')
 const note=make('div','deskWarning');note.setAttribute('role','alert');note.hidden=true;frame.append(note)
 let warningTimer
 function warn(message){
  note.textContent=message;note.hidden=false
  clearTimeout(warningTimer);warningTimer=setTimeout(()=>note.hidden=true,5500)
 }
 function dialog(cls,title){
  const d=document.createElement('dialog')
  d.className='editorDesk '+cls;d.setAttribute('aria-label',title)
  d.onclick=e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()}
  d.onclose=()=>d.remove()
  root.append(d);d.showModal()
  return d
 }
 function busy(){
  const d=dialog('waitDesk','Working on it…')
  d.onclick=null;d.oncancel=e=>e.preventDefault()
  d.innerHTML=waitMessage
  return d
 }
 async function withWait(work){
  const d=busy()
  try{return await work()}finally{if(d.open)d.close()}
 }
 async function task(fn,output,confirm=false){
  if(!alive()||s.busy||!apply())return
  const d=confirm?busy():null
  s.busy=true
  try{
   if(d)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   if(!alive())return
   const result=await (confirm||output?fn():progress.run(fn))
   if(!alive())return
   d?.close();s.busy=false
   if(output)await output(result)
  }catch(e){if(alive())warn(e.message||'Could not process the document.')}
  finally{s.busy=false;if(d?.open)d.close()}
 }
 async function asPdf(file,sheets=[]){
  return rotateFile(file,await convertPdf(file,sheets),sheets)
 }
 async function convertPdf(file,sheets){
  const ext=file.name.split('.').pop().toLowerCase()
  if(ext==='pdf')return file
  const name=file.name.replace(/\.[^.]+$/,'.pdf')
  if(['jpg','jpeg','png','webp'].includes(ext))return new File([await browserJob(tools.imgpdf,[file])],name,{type:'application/pdf'})
  if(!['docx','pptx','xlsx'].includes(ext))throw Error('Select a PDF, Office document or image.')
  if(ext!=='xlsx')return new File([await browserJob(tools[ext+'2pdf'],[file])],name,{type:'application/pdf'})
  // The single-table converter reads just the first sheet. Use the print
  // selection so hidden data stays out of a shared copy of a workbook.
  const {PDFDocument}=window.PDFLib
  const pdf=await PDFDocument.create()
  for(const {page:sheet,rows,columns,overlays} of await printSheets(file)){
   const first=pdf.getPageCount()
   for(let col=0;col<columns.length;col+=12){
    const band=columns.slice(col,col+12)
    const csv=rows.map(row=>band.map(i=>'"'+String(row[i]??'').replaceAll('"','""')+'"').join(',')).join('\n')
    const result=await browserJob(tools.xlsx2pdf,[new File([csv],'sheet.csv')])
    const source=await PDFDocument.load(await result.arrayBuffer())
    for(const page of await pdf.copyPages(source,source.getPageIndices()))pdf.addPage(page)
   }
   if(overlays.length&&first===pdf.getPageCount())pdf.addPage()
   while(sheets.length<pdf.getPageCount())sheets.push(sheet)
   for(const overlay of overlays){
    const page=pdf.getPage(first),image=await pdf.embedPng(await overlay.arrayBuffer())
    const {width,height}=image.scaleToFit(page.getWidth()-96,page.getHeight()-96)
    page.drawImage(image,{x:48,y:page.getHeight()-48-height,width,height})
   }
  }
  if(!pdf.getPageCount())throw Error('No visible worksheets to export.')
  return new File([await pdf.save()],name,{type:'application/pdf'})
 }
 async function convert(id,pdf){
  if(id==='pdf')return pdf
  const tool=tools[({docx:'pdfdoc',xlsx:'pdfxls',pptx:'pdfppt',image:'pdfpics',compress:'compress'})[id]]
  try{return await browserJob(tool,[pdf],id==='docx'?{mode:'Page images'}:{})}
  catch(err){
   if(id!=='xlsx'||!err.message.includes('No aligned table'))throw err
   const rows=[]
   await readPDF(pdf,async doc=>{
    for(let i=1;i<=doc.numPages;i++){
     const page=await doc.getPage(i),content=await page.getTextContent()
     let line=''
     for(const item of content.items){
      if(!item.str)continue
      line+=item.str
      if(item.hasEOL&&line.trim()){rows.push({Page:i,Text:line.trim()});line=''}
     }
     if(line.trim())rows.push({Page:i,Text:line.trim()})
    }
   })
   if(!rows.length)throw Error('No selectable text. Run OCR before exporting this file to Excel.')
   return browserJob(tools.jsonxls,[new File([JSON.stringify(rows)],'pages.json')])
  }
 }
 function download(file,name,native){
  const a=document.createElement('a'),url=URL.createObjectURL(file)
  a.href=url;a.download=name;root.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  if(native){s.exportSize=file.size;save()}else exported()
 }
 done.onclick=()=>task(currentFile,file=>finishPanel({dialog,withWait,ic,esc,fmt,file,kind:s.kind,asPdf,convert,download,printDocument,action,alive}),true)
 const fileButton=$('switch'),originalOpen=fileButton.onclick
 const upload=make('input','uploadInput')
 upload.type='file';upload.accept='.'+s.kind;upload.hidden=true;root.append(upload)
 upload.onchange=async()=>{
  const file=upload.files[0]
  upload.value=''
  if(!file)return
  if(!file.name.toLowerCase().endsWith('.'+s.kind))return warn('Choose a '+s.kind.toUpperCase()+' document.')
  // Cancelling or choosing an unreadable document must retain the current edit.
  const tool=tools[({pdf:'pdfedit',docx:'docedit',xlsx:'sheetedit',pptx:'pptedit'})[s.kind]]
  await task(()=>browserJob(tool,[file],{page:0},'inspect'),()=>open(file))
 }
 const input=make('input','mergeInput')
 input.type='file';input.multiple=true;input.accept='.pdf,.docx,.pptx,.xlsx,.jpg,.jpeg,.png,.webp';input.hidden=true;root.append(input)
 input.onchange=()=>{
  const files=[...input.files]
  input.value=''
  if(files.length)action('merge',s.index,files)
 }
 function confirmCopy(fn){
  const d=dialog('confirmCopy','Continue as PDF?')
  d.innerHTML='<h2>Continue as PDF?</h2><p>Page tools work on a PDF copy of your edits. Office layouts may change. Your original stays on this device. Use Undo to return to the original format.</p><div><button data-close>Cancel</button><button class="accent">Create PDF copy</button></div>'
  d.querySelector('.accent').onclick=()=>{d.close();fn()}
 }
 async function action(id,index=s.index,data){
  if(!alive()||s.busy)return
  if(id==='merge'&&!data)return input.click()
  if(innerWidth<891&&root.classList.contains('showPages'))toggleRail(false)
  if(id==='rotate')return rotate({[index]:90})
  if(id==='arrange')return task(currentFile,source=>organize({dialog,ic,esc,source,asPdf,replaceFile,readPDF,render,download,active:index,s,alive,rotate,turn,nativeOrder:officeOrder(source,s.kind)}))
  if(s.kind!=='pdf'){
   if(id==='crop')return task(async()=>{
    const pdf=await asPdf(await currentFile())
    return readPDF(pdf,async doc=>{
     const i=Math.min(index,doc.numPages-1)
     const {width:w,height:h}=(await doc.getPage(i+1)).getViewport({scale:1})
     const canvas=await render(doc,i+1,Math.min(140,72*Math.sqrt(3000000/(w*h))))
     return {pdf,i,canvas,count:doc.numPages,data:{w,h}}
    })
   },({pdf,i,canvas,count,data})=>cropPanel({dialog,ic,s:{index:i,count,data},pageRange,canvas,submit:options=>task(()=>transform(pdf,i,'resize',options))}))
   return confirmCopy(()=>task(async()=>{
    const pdf=await asPdf(await currentFile())
    const total=await readPDF(pdf,d=>d.numPages)
    await transform(pdf,Math.min(index,total-1),id,data)
   }))
  }
  if(id==='crop'){
   if(index!==s.index)await move(index)
   if(s.index!==index||!apply())return
   await paint()
   if(!alive())return
   const angle=+paper.dataset.angle,preview=turnedCanvas(paper.querySelector('canvas'),angle)
   const data=angle%180?{w:s.data.h,h:s.data.w}:s.data
   cropPanel({dialog,ic,s:{index:s.index,count:s.count,data},preview,pageRange,submit:options=>action('resize',index,options)})
   return
  }
  return task(async()=>transform(await currentFile(),index,id,data))
 }
 async function transform(pdf,index,id,data){
  if(id==='merge'){
   const list=[]
   for(const file of data){
    const ext=file.name.split('.').pop().toLowerCase()
    if(!ext)throw Error('Choose a document or image.')
    list.push(await asPdf(file))
   }
   data=list
  }
  const next=await changePages(pdf,index,id==='resize'?'crop':id,data)
  if(alive())await replaceFile(next.file,next.index)
 }
 let menu,trigger,menuAnchor
 function dismiss(){
  menu?.remove();menu=null
  trigger?.setAttribute('aria-expanded','false');trigger=null
 }
 function pop(anchor,items,callback){
  if(trigger===anchor)return dismiss()
  dismiss();trigger=anchor
  menu=document.createElement('div');menu.className='deskMenu'
  anchor.setAttribute('aria-expanded','true')
  for(const [id,title,icon,disabled] of items){
   const b=document.createElement('button')
   b.innerHTML=ic(icon,17)+title;b.dataset.item=id;b.disabled=!!disabled
   b.onclick=()=>{dismiss();callback(id)}
   menu.append(b)
  }
  root.append(menu)
  const a=anchor.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight
  menuAnchor=a
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,a.left<240?a.left:a.right-w))+'px'
  menu.style.top=Math.max(8,a.bottom+h+10>innerHeight?a.top-h-5:a.bottom+5)+'px'
  menu.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!trigger.contains(e.target))dismiss()},{signal})
 document.addEventListener('keydown',e=>{
  if(!menu)return
  if(e.key==='Escape'){e.preventDefault();trigger.focus({preventScroll:true});dismiss()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   const choices=[...menu.querySelectorAll('button:enabled')]
   choices[(choices.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)+choices.length)%choices.length].focus()
  }
 },{signal})
 root.addEventListener('scroll',()=>{
  if(!trigger)return
  const r=trigger.getBoundingClientRect()
  if(Math.abs(r.top-menuAnchor.top)>2||Math.abs(r.left-menuAnchor.left)>2)dismiss()
 },{capture:true,signal})
 window.addEventListener('resize',dismiss,{signal})
 fileButton.onclick=()=>pop(fileButton,[['open','Upload new document','extract'],['merge','Merge with current','pages2']],id=>id==='open'?upload.click():action(id))
 const pageMenu=(anchor,i)=>pop(anchor,[
  ['rotate','Rotate','redo'],['duplicate','Duplicate','pages2'],['delete','Delete','delete',s.count===1&&s.kind==='pdf'],
  ['arrange','Rearrange pages','order'],['crop','Crop and resize','resize']
 ],id=>action(id,i))
 function toggleRail(value){
  if(!rail)return
  root.classList.toggle('showPages',value)
  root.dataset.pages=value?'open':'closed'
  pages.classList.toggle('active',value)
  pages.setAttribute('aria-pressed',String(value))
  paint()
  if(value&&s.kind!=='pdf')officeThumbs()
 }
 const studio=root.querySelector('.studio')
 if(!rail){
  rail=make('section','rail','<div id="thumbs"></div>')
  studio.classList.add('paged');studio.prepend(rail)
 }
 let wordPage=0,railCount=s.kind==='docx'?1+s.data.layout.filter(p=>p.pageBreak).length:s.count
 function navigate(index){
  if(index<0||index>=railCount||s.busy)return
  if(s.kind==='docx'){
   wordPage=index
   const slot=surface.querySelector('.pageSlot')
   const breaks=paper.querySelectorAll('.explicitBreak')
   const top=breaks[index-1]?.getBoundingClientRect().top
   surface.scrollTop=index&&top!=null?surface.scrollTop+top-surface.getBoundingClientRect().top-38:(slot?.offsetTop||0)+paper.getBoundingClientRect().height*index/railCount
   sync()
  }else move(index)
  if(innerWidth<891&&root.classList.contains('showPages'))toggleRail(false)
 }
 function makeThumbs(n){
  railCount=n
  $('thumbs').innerHTML=Array.from({length:n},(_,i)=>'<button data-page="'+i+'" data-number="'+(i+1)+'" aria-label="Go to page '+(i+1)+'"><span class="mini" id="mini'+i+'"></span></button>').join('')
  if(s.kind==='xlsx')s.data.sheetNames.forEach((name,i)=>$('mini'+i).textContent=name)
 }
 if(!rail.querySelector('[data-page]'))makeThumbs(railCount)
 function bindThumbs(){
  rail.querySelectorAll('[data-page]').forEach(b=>{
   b.dataset.number=+b.dataset.page+1
   b.onclick=()=>navigate(+b.dataset.page)
  })
 }
 let preparing=false
 async function officeThumbs(){
  if(preparing||!alive())return
  preparing=true
  try{
   const file=await asPdf(await currentFile())
   if(!alive())return
   await readPDF(file,async doc=>{
    if(s.kind==='docx'&&doc.numPages!==railCount){
     const controls=rail.querySelector('.pageActions')
     makeThumbs(doc.numPages);bindThumbs();rail.append(controls)
     wordPage=Math.min(wordPage,railCount-1)
     jump.nextElementSibling.textContent='/ '+railCount
     sync()
    }
    if(s.kind==='xlsx'&&doc.numPages!==railCount)return
    for(let i=0;i<Math.min(doc.numPages,railCount);i++){
     if(!alive())return
     const width=(await doc.getPage(i+1)).getViewport({scale:1}).width
     const c=await render(doc,i+1,72*260/width)
     if(alive())$('mini'+i)?.replaceChildren(c)
    }
   })
  }catch(err){if(alive())warn(err.message)}
  finally{preparing=false}
 }
 pages.onclick=()=>toggleRail(!root.classList.contains('showPages'))
 if(rail){
  bindThumbs()
  const initial=root.dataset.pages==='open'
  root.classList.toggle('showPages',initial)
  pages.classList.toggle('active',initial);pages.setAttribute('aria-pressed',String(initial))
  const caption=make('div','railCaption','<span>Manage pages</span>'+button('hidePages','Close pages',ic('close',16)))
  rail.prepend(caption);$('hidePages').onclick=()=>toggleRail(false)
  const arrange=make('button','orgStart',ic('order',16)+'Rearrange pages')
  arrange.onclick=()=>action('arrange');caption.after(arrange)
  const controls=make('div','pageActions',button('moveUp','Move up',chevron)+button('moveDown','Move down',chevron)+button('dropPage','Delete page',ic('delete',14))+button('miniMenu','Page actions',dots))
  rail.append(controls)
  $('moveUp').onclick=()=>action('up',currentPage());$('moveDown').onclick=()=>action('down',currentPage())
  $('dropPage').onclick=()=>action('delete',currentPage());$('miniMenu').onclick=e=>pageMenu(e.currentTarget,currentPage())
 }
 const currentPage=()=>s.kind==='docx'?wordPage:s.index
 const jump=$('pageJump')
 $('pageUp').onclick=()=>navigate(currentPage()-1);$('pageDown').onclick=()=>navigate(currentPage()+1)
 jump.onfocus=()=>jump.select()
 jump.onchange=()=>{const n=Number(jump.value);jump.value=currentPage()+1;if(Number.isInteger(n)&&n>=1&&n<=railCount)navigate(n-1)}
 jump.onkeydown=e=>{if(e.key==='Enter')jump.blur()}
 const oldZoom=$('zoom').onclick
 $('fit').onclick=()=>{
  const bounds=paper.getBoundingClientRect()
  const ratio=Math.min((surface.clientWidth-(innerWidth<650?26:65))/bounds.width,(surface.clientHeight-110)/bounds.height)
  if(ratio>0)scale(s.zoom*ratio)
 }
 $('zoom').onclick=()=>{
  const input=document.createElement('input')
  input.setAttribute('aria-label','Zoom percentage')
  input.value=Math.round(s.zoom*100)
  $('zoom').hidden=true;$('zoom').after(input);input.select()
  input.onblur=()=>{const n=+input.value;input.remove();if(alive()){$('zoom').hidden=false;if(n>0)scale(n/100)}}
  input.onkeydown=e=>{if(e.key==='Enter')input.blur();if(e.key==='Escape'){e.preventDefault();input.value='';input.blur()}}
 }
 function sync(){
  const at=currentPage()
  jump.value=at+1
  jump.nextElementSibling.textContent='/ '+railCount
  const number=surface.querySelector('.pageStrip strong')
  if(number&&s.kind==='docx')number.textContent='#'+(at+1)
  $('pageUp').disabled=at===0;$('pageDown').disabled=at===railCount-1
  if(rail){
   $('moveUp').disabled=at===0;$('moveDown').disabled=at===railCount-1;$('dropPage').disabled=railCount===1
   const target=$('mini'+at)?.parentElement
   if(s.kind==='docx')rail.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b===target))
   if(target&&target.nextElementSibling!==rail.querySelector('.pageActions')){
    target.after(rail.querySelector('.pageActions'))
    if(root.classList.contains('showPages'))target.scrollIntoView({block:'nearest'})
   }
  }
 }
 // Share the same page pixels and model between the active editor and the
 // surrounding previews. The Pages rail never supplies a canvas to the stack.
 const stack=make('div','deskStack')
 surface.append(stack)
 const slots=[],previews=[],pdf=s.kind==='pdf'
 let current=-1,zoomValue,scrollTimer,ignoreScroll=false
 const nearby=new Set(),pending=new Set()
 let rendering=false
 function display(i,item){
  const b=previews[i]
  if(!alive()||b.hidden||i===s.index)return
  const model=item.model,angle=((model.displayRotation||0)+turn(i))%360
  const ratio=angle%180?model.h+'/'+model.w:model.w+'/'+model.h
  slots[i].style.setProperty('--ratio',ratio)
  b.replaceChildren(makePreview(item,angle))
  b._snapshot=changes()
  b._turn=turn(i)
  b._rows=model.items.length
 }
 function refreshPreview(i){
  const b=previews[i]
  if(!b||!alive()||b.hidden||i===s.index||!nearby.has(i))return
  if(b._snapshot===changes()&&b._turn===turn(i)&&b._rows===s.models.get(i)?.items.length)return
  const item=s.pages.peek(i,changes())
  if(item)display(i,item)
  else if(!pending.has(i)){pending.add(i);queueMicrotask(previewQueue)}
 }
 async function previewQueue(){
  if(rendering||!alive()||!pending.size)return
  rendering=true
  try{
   await readPDF(s.file,async doc=>{
    for(const i of pending){
     pending.delete(i)
     if(!alive())return
     if(i===s.index||!nearby.has(i))continue
     try{
      const item=await s.pages.get(i,changes(),doc)
      if(!alive())return
      if(nearby.has(i)&&i!==s.index){
       if(s.pages.peek(i,changes())===item)display(i,item)
       else refreshPreview(i)
      }
     }catch{
      if(alive()&&i!==s.index)previews[i].textContent='Open page '+(i+1)
     }
    }
   })
  }catch{pending.clear()}finally{rendering=false;if(pending.size)previewQueue()}
 }
 const observer=new IntersectionObserver(entries=>{
  if(!alive())return
  for(const entry of entries){
   const i=+entry.target.dataset.pageIndex,b=previews[i]
   if(entry.isIntersecting){
    nearby.add(i);refreshPreview(i)
   }else{
    nearby.delete(i);pending.delete(i)
    b.replaceChildren();b._snapshot=null
   }
  }
 },{root:surface,rootMargin:'760px 0px'})
 function makePage(i){
  const slot=document.createElement('div')
  slot.className='pageSlot'
  slot.innerHTML='<div class="pageStrip"><strong>#'+(i+1)+'</strong>'+
   button('pageAdd'+i,'Add a blank page below page '+(i+1),ic('add',18))+
   '<div>'+button('pageCrop'+i,'Crop and resize page '+(i+1),cropIcon)+button('pageMore'+i,'More actions for page '+(i+1),dots)+'</div></div>'
  stack.append(slot)
  $('pageAdd'+i).onclick=()=>action('blank',pdf?i:currentPage())
  $('pageCrop'+i).onclick=()=>action('crop',pdf?i:currentPage())
  $('pageMore'+i).onclick=e=>pageMenu(e.currentTarget,pdf?i:currentPage())
  slots[i]=slot
  if(pdf){
   const preview=document.createElement('button')
   preview.className='deskPreview';preview.dataset.preview=i
   preview.setAttribute('aria-label','Edit page '+(i+1))
   preview.onclick=async e=>{
    const key=e.target.closest('[data-preview-key]')?.dataset.previewKey
    await activate(i)
    if(key&&alive()&&s.index===i&&s.data.items.some(r=>r.key===key))await select(key)
   }
   slot.append(preview);previews[i]=preview
   thumbnail(i)
   // Slots remain measurable while their preview is hidden by the live
   // editor. A long jump must evict the old page even without scrolling.
   slot.dataset.pageIndex=i
   observer.observe(slot)
  }
 }
 function thumbnail(i){
  const b=previews[i],mini=$('mini'+i)
  const c=mini?.querySelector('canvas')
  if(!b||!c)return
  const delta=(turn(i)-Number(mini.dataset.turn||0)+360)%360
  if(delta){
   mini.replaceChildren(turnedCanvas(c,delta,260))
   mini.dataset.turn=String(turn(i))
  }
  if(i===s.index)return
  const visible=slots[current]
  const before=i<current?visible.getBoundingClientRect().top:0
  const size=s.pageSizes?.[i],w=size?.[turn(i)%180?'height':'width'],h=size?.[turn(i)%180?'width':'height']
  slots[i].style.width=Math.min(surface.clientWidth-(innerWidth<650?26:65),(w||Infinity)*2.4)*s.zoom+'px'
  if(w&&h)slots[i].style.setProperty('--ratio',w+'/'+h)
  if(i<current)surface.scrollTop+=visible.getBoundingClientRect().top-before
  if(nearby.has(i))refreshPreview(i)
 }
 if(pdf)for(let i=0;i<s.count;i++)makePage(i)
 else makePage(s.index)
 let anchor
 async function activate(i){
  if(i===s.index||!alive()||s.busy||anchor||document.querySelector('dialog[open]'))return
  anchor={index:i}
  try{await move(i)}finally{anchor=null}
 }
 const face=make('div','pageFace'),viewport=make('div','turnViewport')
 paper.before(viewport);face.append(paper);viewport.append(face)
 function orient(){
  if(!alive()||!slots[current]||!viewport.isConnected)return
  orientLayer(viewport,face,+paper.dataset.angle||0)
  slots[current].style.width=viewport.style.width
 }
 const resizeFace=new ResizeObserver(orient)
 resizeFace.observe(face)
 function layout(az,w,h,reset){
  const i=s.index
  if(!pdf&&!slots[i]){stack.replaceChildren();slots.length=0;makePage(i)}
  if(anchor?.index===i)anchor.top=slots[i].getBoundingClientRect().top
  if(current!==i){
   if(previews[current]){
    previews[current].hidden=false
   }
   if(previews[i]){
    previews[i].hidden=true
    previews[i].replaceChildren();previews[i]._snapshot=null
    pending.delete(i)
   }
   slots[i].append(viewport)
   current=i
  }
  if(pdf){
   stack.style.setProperty('--sheet-width',Math.max(1,(surface.clientWidth-(innerWidth<650?26:65))*s.zoom)+'px')
   const before=slots[i].getBoundingClientRect().top
   for(let j=0;j<slots.length;j++){
    if(j===i)continue
    const mini=$('mini'+j)
    if(mini&&Number(mini.dataset.turn||0)!==turn(j))thumbnail(j)
    const measure=s.pageSizes?.[j]
    slots[j].style.width=Math.min(surface.clientWidth-(innerWidth<650?26:65),(measure?.[turn(j)%180?'height':'width']||Infinity)*2.4)*s.zoom+'px'
   }
   for(const j of nearby)refreshPreview(j)
   if(!reset&&zoomValue===s.zoom)surface.scrollTop+=slots[i].getBoundingClientRect().top-before
   slots[i].style.setProperty('--ratio',+paper.dataset.angle%180?h+'/'+w:w+'/'+h)
  }
  orient()
  if(s.kind==='xlsx')slots[i].style.minWidth=Math.max(300,surface.clientWidth-(innerWidth<650?26:65))+'px'
  if(reset||zoomValue!==s.zoom){
   ignoreScroll=true
   if(anchor?.index!==i){
    surface.scrollTop+=slots[i].getBoundingClientRect().top-surface.getBoundingClientRect().top
    if(reset)surface.scrollLeft=0
   }else surface.scrollTop+=slots[i].getBoundingClientRect().top-anchor.top
   zoomValue=s.zoom
   requestAnimationFrame(()=>ignoreScroll=false)
  }
 }
 // Only react to actual canvas movement. A single gesture can deliver many
 // wheel/touch events, and layout and focus changes can scroll the same box.
 let userScrollUntil=0,scrollEnd,scrolling=false
 function intent(){userScrollUntil=performance.now()+400}
 for(const event of ['wheel','touchmove'])surface.addEventListener(event,intent,{signal,passive:true})
 surface.addEventListener('keydown',e=>{
  if(['PageDown','PageUp','ArrowUp','ArrowDown','Home','End'].includes(e.key))intent()
 },{signal})
 function settled(){
  userScrollUntil=0
  if(s.kind==='docx'&&railCount>1&&surface.scrollHeight>surface.clientHeight&&!s.busy){
   const page=paper.getBoundingClientRect(),box=surface.getBoundingClientRect()
   const breaks=paper.querySelectorAll('.explicitBreak')
   const y=box.top+box.height*.35
   const next=breaks.length===railCount-1&&+paper.dataset.angle===0
    ?Array.from(breaks).filter(b=>b.getBoundingClientRect().top<=y).length
    :Math.floor((y-page.top)/Math.max(1,page.height)*railCount)
   wordPage=Math.max(0,Math.min(railCount-1,next));sync()
  }
  scrolling=false
 }
 surface.addEventListener('scroll',()=>{
  if(!ignoreScroll&&!s.busy&&(scrolling||performance.now()<userScrollUntil)){
   scrolling=true
   clearTimeout(scrollEnd);scrollEnd=setTimeout(settled,180)
  }
  if(!pdf)return
  clearTimeout(scrollTimer)
  if(ignoreScroll||current<0||s.busy||anchor)return
  scrollTimer=setTimeout(()=>{
   const rect=surface.getBoundingClientRect(),y=rect.top+rect.height*.4
   // A short landscape page can fit entirely above the auto-activation
   // threshold. Closing its inline field must not jump to the next page.
   const active=slots[current]?.getBoundingClientRect()
   if(active&&active.top>=rect.top-1&&active.bottom<=rect.bottom+1)return
   // At the end of a swipe a short last page may never reach the 40% line.
   const bottom=scrolling&&surface.scrollTop+surface.clientHeight>=surface.scrollHeight-1
   const i=bottom?slots.length-1:slots.findIndex(el=>{const r=el.getBoundingClientRect();return r.top<=y&&r.bottom>=y})
   if(i>=0&&i!==s.index&&!paper.querySelector('#inlineValue,#selectionRing')&&!$('scanDock')?.children.length)activate(i)
  },150)
 },{signal})
 function dispose(){
  controller.abort();observer.disconnect();resizeFace.disconnect();pending.clear();nearby.clear()
  clearTimeout(scrollTimer);clearTimeout(warningTimer);dismiss()
  clearTimeout(scrollEnd)
  for(const d of root.querySelectorAll('dialog.editorDesk'))d.remove()
  root.classList.remove('wideEdit','showPages')
  fileButton.onclick=originalOpen;fileButton.removeAttribute('aria-expanded')
  $('fit').onclick=$('zoom').onclick=oldZoom;$('zoom').hidden=false
  $('fit').querySelector('span')?.remove()
  scaleBox.querySelector('input')?.remove()
  commands.append(scaleBox)
  surface.append(paper);frame.before(surface)
  for(const n of nodes)n.remove()
 }
 if(root.classList.contains('showPages')&&s.kind!=='pdf')queueMicrotask(officeThumbs)
 return {layout,orient,asPdf,thumbnail,refreshPreview,sync,warn,dispose,minZoom:.1}
}

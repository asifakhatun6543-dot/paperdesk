import {graphicPicker} from './object-select.js?v=881c012da7b1'
import {areaKeys,areaSelect,pickArea,selectionFrame} from './area-select.js?v=4f915685f492'
import {formatBar,moreTextTools,hyperlink,localSpinner} from './format-bar.js?v=dea035a0d41a'
import {pageCache,previewLayer,hitBounds} from './page-cache.js?v=f3a601b9f8d1'
import {localRect,localPoint,uprightSize,rotatedPDF,turnedCanvas} from './turns.js?v=1f50a4ff6433'
import {desktopEditor,editorProgress} from './desktop-editor.js?v=01525eb2c5e9'
import {sourceCanvas,renderPicture,rectPixels} from './scan.js?v=37be4260c569'
import {bounds,contains,shift,textHits,inkBox,dateColor,renderedInk,editorDialog} from './markup.js?v=4e7bdc946e3b'
import {picture,signature} from './sign.js?v=bd1097d0b416'
import {ocrLanguage,printSheets,workbookPDF,pageScanner,browserJob,readPDF,pageModel,pdfSurface,drawMarks,activeMarks,render,fontCSS} from './engine.js?v=ebae027e4125'
const $=id=>document.getElementById(id)
const S=(n,min,max)=>Math.max(min,Math.min(max,n))
const faces=['Arial','Times New Roman','Georgia','Courier New','Calibri','Verdana','Tahoma','Trebuchet MS','Helvetica','Cambria','Garamond','Segoe UI','Comic Sans MS','Noto Sans','Nirmala UI']
export function workshop({root,handlers,showEntry,focusText,translateUI,openTool,tool,tools,features,formatInfo,formatIcon,ic,esc,fmt,home,file,sample,paintTheme,record}){
 const urls=new Map()
 const controller=new AbortController()
 const snapshots=new WeakMap(),progress=editorProgress(root)
 let desktop,exportSnapshot
 let state=null,revision=0,seq=0,saved=null,draft=null,selected=null,mode='select',picked=null,dateInk=null,color='#262626',viewToken=0,exportUrl=null,searchQuery='',searchOpen=false
 const isViewer=()=>['pdfview','docxview','pptview','xlsxview'].includes(tool.id)
 const editorMap={pdf:'pdfedit',docx:'docedit',pptx:'pptedit',xlsx:'sheetedit'}
 // Viewer routes share their document format's decoder and writer.
 const documentTool=()=>tools[editorMap[tool.editor]]||tool
 const glyph={
  object:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M8 8h8v8H8z',
  region:'M4 4l6 16 2-7 7-2zM13 14l6 6',
  boxes:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M8 9V8h8v1m-4-1v8m-2 0h4',
  edit:'M3 6V4h13v2M9 4v15m-4 0h6m2-3 7-7 2 2-7 7-3 1z',
  add:'M3 6V4h13v2M9 4v15m-4 0h8m5-9v9m-4-4h8',
  highlight:'m7 14 9-11 5 4-9 11-5-4ZM6 15l-3 4h6l1-1M3 22h18',
  pen:'m15 5 4 4m-16 12 5-1L21 7a3 3 0 0 0-4-4L4 16z',
  erase:'M3 14 13 4a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8H8l-5-5zM8 9l8 8m-4 3h9',
  blank:'M3 5h18v14H3zM6 9h12m-12 3h12m-12 3h8',
  sticky:'M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8m-8 4h3',
  watermark:'M12 2c-3 5-7 9-7 13a7 7 0 0 0 14 0c0-4-4-8-7-13ZM9 15a3 3 0 0 0 3 3',
  date:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h3',
  sign:'M3 17C9 13 14 3 10 3S3 18 8 17c3-1 4-6 6-6s-2 7 2 5l5-3M3 21h18',
  image:'M4 4h16v16H4zM4 17l6-6 4 4 2-2 4 4M16 8a1 1 0 1 0 0 .01',
  check:'M4 12l5 5L20 6',cross:'m6 6 12 12M6 18 18 6',
  undo:'M4 5v6h6M5 10c5-7 16-4 15 4-.5 4-3 6-8 6',
  redo:'M20 5v6h-6m5-1C14 3 3 6 4 14c.5 4 3 6 8 6'
 }
 const toolIcon=(id,fallback)=>glyph[id]?'<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="'+glyph[id]+'"/></svg>':ic(fallback,18)
 const btn=(id,icon,text,title=text)=>`<button type="button" id="${id}" title="${esc(title)}" aria-label="${esc(title)}">${toolIcon(id,icon)}${text?'<span>'+esc(text)+'</span>':''}</button>`
 const printButton=`<button type="button" id="printDocument" aria-label="Print document" title="Print document"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 11h1"/></svg></button>`
 const mainBar=()=>`<div class="bar"><span class="wbrand"><img src="./mark.svg" width="30" height="30" alt="">PDFWITHLOVE</span><i></i><div class="filename" title="${esc(state.file.name)}"><span>${esc(state.file.name)}</span><small id="fileStatus">${fmt(state.file.size)}</small></div><div class="grow"></div>${printButton}${btn('switch','folder','Open','Open another file')+(isViewer()?btn('openEditor','edit','Edit','Open in editor'):'')+btn('export','download','Download',isViewer()?'Download file':'Download edited file')}</div>`
 const backButton=()=>btn('leave','back','Back','Back to previous screen')
 function requestExit(next,back=false){
  if(state&&(!isViewer()&&back||draft||saved!==changes()))editorDialog(root,'leave',next)
  else next()
 }
 const editing=()=>mode==='select'||mode==='edit'
 let graphics=null
 function clear(){
  graphics?.close();graphics=null
  formatting.hide();live=null;details=false
  progress.reset()
  desktop?.dispose();desktop=null;exportSnapshot=null
  clearTimeout(renderTimer)
  state?.ocr.abort()
  state?.releasePrint?.()
  for(const url of urls.values())URL.revokeObjectURL(url);urls.clear()
  viewToken++;seq++;revision++;state=null;draft=null;selected=null;mode='select';picked=null
  if(exportUrl)URL.revokeObjectURL(exportUrl)
  exportUrl=null
 }
 function close(){
  clear();controller.abort();root.remove();document.body.classList.remove('working');home()
 }
 function choose(id=tool.id,logOpen=true){
  clear();tool=tools[id]
  if(logOpen)record(tool.id,'open')
  showEntry(root,tool,handlers)
 }
 function info(s,bad=false){
  if(!$('wStatus'))return
  if(desktop&&bad)desktop.warn(s)
  $('wStatus').textContent=s;$('wStatus').classList.toggle('problem',bad)
 }
 async function load(f){
  const example=!f,v=++seq;info('Opening document…')
  try{
   if(!f){
    const path=tool.samples[0],res=await fetch('./samples/'+path);if(!res.ok)throw Error('Sample unavailable.')
    f=new File([await res.blob()],path)
   }
   if(v!==seq)return
   let kind=f.name.split('.').pop().toLowerCase()
   if(['png','jpg','jpeg','webp','bmp','avif'].includes(kind)){
    const result=await browserJob(tools.imgpdf,[f])
    if(v!==seq)return
    f=new File([result],f.name.replace(/\.[^.]+$/,'.pdf'),{type:'application/pdf'})
    kind='pdf';tool=tools[isViewer()?'pdfview':'pdfedit']
   }
   if(kind!==tool.editor)throw Error("Choose a "+tool.editor.toUpperCase()+" file for this "+(isViewer()?"viewer":"editor")+".")
   if(!f.size)throw Error('Choose a nonempty PDF, DOCX, PPTX or XLSX.')
   // Keep the picker and its status visible until the first page is ready.
   // Build the model and pixels from the same PDF.js document and cache both.
   const next={file:f,kind,models:new Map()}
   let data
   if(kind==='pdf'){
    next.pages=pageCache(next,{readPDF,pageModel,pdfSurface},!isViewer())
    data=(await next.pages.get(0,{})).model
   }else{
    data=await browserJob(documentTool(),[f],{page:0,viewer:isViewer()},'inspect')
    next.models.set(0,data)
   }
   if(v!==seq)return
   saved={}
   state=Object.assign(next,{showText:false,sources:new Map(),scanned:new Set(),preparing:null,reading:null,ocr:new AbortController(),regions:0,index:0,count:data.count||data.layouts?.length||1,data,history:[saved],pos:0,zoom:1,busy:false})
   snapshots.set(saved,{file:f,tool})
   const focus=focusText
   focusText=null
   board(next.pages)
   const feedback=isViewer()?null:loadingFeedback()
   await paint(true)
   if(v!==seq)return
   record(tool.id,example?'sample':'file')
   thumbnails(state)
   const ready=scanPage()
   if(feedback)ready.then(feedback,()=>feedback(true))
   if(focus?.request&&v===seq){
    root.querySelector(focus.request==='sign'?'button[data-mode=sign]':'button[data-mode=add]')?.click()
    return
   }
   if(focus?.page)await move(focus.page)
   if(focus&&v===seq&&state?.index===focus.page&&currentItem(focus.key))await select(focus.key)
  }catch(err){if(v===seq){record(tool.id,'failed');if(state){state=null;choose(tool.id,false)}info(/password|encrypted/i.test(err.message)?'Open a copy with its password removed first.':err.message,true)}}
 }
 async function openEditor(){
  const s=state
  if(!s||s.busy)return
  s.busy=true
  try{
   // The read-only model lacks image placements and edit-time rotation.
   if(s.kind==='pdf'){
    const index=s.index
    const data=await readPDF(s.file,d=>pageModel(d,index,true))
    if(s!==state||index!==s.index)return
    s.ocr.abort();s.ocr=new AbortController();s.preparing=null;s.reading=null
    s.models=new Map([[index,data]]);s.data=data;s.scanned.clear()
   }
   tool=tools[editorMap[s.kind]]
   snapshots.get(changes()).tool=tool
   searchQuery='';selected=null;mode='select';picked=null
   board();await paint(true);thumbnails(s);scanPage()
  }catch(e){if(s===state)info(e.message,true)}
  finally{s.busy=false}
 }
 function board(preparedPages){
  desktop?.dispose();desktop=null
  if(state.kind==='pdf')state.pages=preparedPages||pageCache(state,{readPDF,pageModel,pdfSurface},!isViewer())
  const pdf=state.kind==='pdf',sheet=state.kind==='xlsx',viewer=isViewer(),word=state.kind==='docx'&&!viewer
  state.showText=!viewer&&state.boxPreference!==false
  root.innerHTML=mainBar()+`<div class="commands" aria-label="${viewer?'Viewer tools':'Editor tools'}">
  ${backButton()}<i></i>
  ${viewer?`
  ${sheet?'<select id="sheetList" aria-label="Worksheet">'+state.data.sheetNames.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+'</select><i></i>':''}
  <button type="button" data-mode="pen" title="Draw on a copy">${toolIcon('pen')}Draw</button>
  <input type="color" id="ink" aria-label="Drawing color" value="${color}">
  ${btn('undo','undo','','Undo')}${btn('redo','redo','','Redo')}<i></i>
  <button type="button" id="copyViewText" title="Copy visible text">${ic('list',17)}Copy text</button>
  `:`
  ${btn('undo','undo','','Undo')}${btn('redo','redo','','Redo')}<i></i>
  ${sheet?'<select id="sheetList" aria-label="Worksheet">'+state.data.sheetNames.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+'</select>':''}
  <button type="button" data-mode="region" title="Select text, a cell or a blank area">${toolIcon("region")}Select</button>
  <button type="button" data-mode="object" title="Select a picture, code or symbol. Tap or drag around it.">${toolIcon("object")}Object</button>
  ${sheet?'':'<button type="button" id="boxes" aria-pressed="false" title="Show or hide text outlines">'+toolIcon('boxes')+'Text boxes</button>'}
  <div class="modes">${[['edit','edit',sheet?'Edit cell':'Edit text'],...(pdf?[['add','text','Add text']]:[]),['highlight','high','Highlight'],['pen','pen','Draw'],['erase','undo','Erase'],['image','image','Image'],['check','check','Check'],['cross','close','Cross'],['blank','rect','Blankout'],['sticky','text','Sticky'],['watermark','text','Watermark'],['date','history','Date'],['sign','pen','Sign ▾']].map(([id,icon,title])=>`<button data-mode="${id}">${toolIcon(id,icon)}${title}</button>`).join('')}
  <select aria-label="Shape" id="shapePick"><option value="">Shape</option><option value="circle">Circle</option><option value="arrow">Arrow</option><option value="line">Line</option></select>
  <input type="file" accept="image/png,image/jpeg,image/webp" hidden id="addPic"></div>
  <input type="color" id="ink" aria-label="Drawing color" value="${color}">`}
  <div class="grow"></div>
  <button type="button" id="toggleSearch" title="Find text (Ctrl+F)" aria-label="Find text" aria-pressed="${searchOpen}" class="${searchOpen?'active':''}">${ic('search',17)}</button><i></i>
  <div class="scale">${btn('zoomout','minus','','Zoom out')}<button id="zoom" title="Fit to view">100%</button>${btn('zoomin','add','','Zoom in')}${btn('fit','fit','','Fit to view')}</div>
  </div>
  <div class="findbar" id="findBar" ${searchOpen?'':'hidden'}>${ic('search',16)}<input type="search" id="viewFind" value="${esc(searchQuery)}" placeholder="Find text in document…" aria-label="Find text"><span id="findCount"></span><button type="button" id="findPrev" title="Previous match" aria-label="Previous match">↑</button><button type="button" id="findNext" title="Next match" aria-label="Next match">↓</button><button type="button" id="findClose" title="Close search" aria-label="Close search">×</button></div>
  <div class="studio ${pdf||state.kind==='pptx'?'paged':''}">
  ${pdf||state.kind==='pptx'?`<section class="rail"><h3>${pdf?'Pages':'Slides'} <small>${state.count}</small></h3><div id="thumbs">${Array.from({length:state.count},(_,j)=>`<button aria-label="Go to ${pdf?'page':'slide'} ${j+1}" data-page="${j}"><span class="mini" id="mini${j}"></span>${j+1}</button>`).join('')}</div></section>`:''}
  ${word?'<div class="wordStage">':''}<div class="surface" id="surface"><div id="paper"></div></div>
  ${word?'<div id="scanDock"></div></div>':''}
  <section id="props" class="props"></section>
  </div>
  <div class="deskfoot"><div id="paging">${state.count>1?'<button id="earlier">Prev</button>':''}<span id="counter"></span>${state.count>1?'<button id="later">Next</button>':''}</div><div id="wStatus" role="status"></div><div class="grow"></div><span id="changed"></span></div>`
  paintTheme()
  const strip=root.querySelector('.commands')
  strip.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||strip.scrollWidth<=strip.clientWidth)return
   e.preventDefault();strip.scrollLeft+=e.deltaY*(e.deltaMode===1?20:1)
  },{passive:false})
  $('surface').addEventListener('click',e=>{
   if(viewer||!editing()||e.target.closest('button,.piece,#inlineValue'))return
   const cell=e.target.closest('td')
   if(!cell)return
   const run=cell.querySelector('.piece')
   if(run)run.click()
  })
  $('surface').addEventListener('pointerdown',e=>{
   if(selected&&editing()&&!e.target.closest('.piece,.pdfHit,[data-edit-key],#selectionRing,.inPlace,td,.pageStrip,.markTarget,.deskPreview'))finishText()
  })
  $('leave').onclick=()=>requestExit(close,true);$('switch').onclick=()=>requestExit(()=>choose())
  if($('openEditor'))$('openEditor').onclick=openEditor
  $('printDocument').onclick=printDocument
  $('export').onclick=download
  $('zoomout').onclick=()=>zoom(-.15);$('zoomin').onclick=()=>zoom(.15);$('zoom').onclick=$('fit').onclick=()=>zoom(0)
  if(sheet)$('sheetList').onchange=e=>move(+e.target.value)
  if($('earlier')){$('earlier').onclick=()=>move(state.index-1);$('later').onclick=()=>move(state.index+1)}
  translateUI(root)
  let findIdx=-1
  const findMatches=()=>{
   const q=searchQuery.trim().toLowerCase()
   if(!q)return []
   const items=state.kind==='pptx'?state.data.items.filter(x=>+x.key.split('.')[0]===state.index):state.data.items
   return items.filter(x=>(x.text||'').toLowerCase().includes(q))
  }
  const syncFindCount=()=>{
   const m=findMatches(),q=searchQuery.trim()
   $('findCount').textContent=q?(m.length?(findIdx>=0?findIdx+1+' / ':'')+m.length+' match'+(m.length===1?'':'es'):'0 matches'):''
   $('findPrev').disabled=!m.length;$('findNext').disabled=!m.length
  }
  const stepFind=dir=>{
   const m=findMatches();if(!m.length)return
   findIdx=findIdx<0?(dir>0?0:m.length-1):(findIdx+dir+m.length)%m.length
   syncFindCount();select(m[findIdx].key)
  }
  const setSearchOpen=open=>{
   searchOpen=open
   $('findBar').hidden=!open
   $('toggleSearch').classList.toggle('active',open)
   $('toggleSearch').setAttribute('aria-pressed',String(open))
   if(open){$('viewFind').focus();$('viewFind').select();syncFindCount()}
   else{searchQuery='';findIdx=-1;$('viewFind').value='';syncFindCount();inspector();paint()}
  }
  $('toggleSearch').onclick=()=>setSearchOpen(!searchOpen)
  $('findClose').onclick=()=>setSearchOpen(false)
  $('findPrev').onclick=()=>stepFind(-1)
  $('findNext').onclick=()=>stepFind(1)
  $('viewFind').oninput=e=>{
   searchQuery=e.target.value;findIdx=-1;syncFindCount();inspector();paint()
  }
  $('viewFind').onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();stepFind(e.shiftKey?-1:1)}
   else if(e.key==='Escape'){e.preventDefault();setSearchOpen(false)}
  }
  syncFindCount()
  if(viewer){
   $('undo').onclick=()=>travel(-1);$('redo').onclick=()=>travel(1)
   $('ink').oninput=e=>color=e.target.value
   root.querySelector('button[data-mode="pen"]').onclick=async()=>{
    if(mode!=='pen'&&state.kind==='docx'&&$('paper').offsetHeight>840){
     try{
      const s=state,file=await browserJob(tools.docx2pdf,[await currentFile()])
      if(state!==s)return
      const pdf=new File([file],s.file.name.replace(/\.docx$/i,'.pdf'),{type:'application/pdf'})
      choose('pdfview',false);await load(pdf)
      if(!state)return
     }catch(e){info(e.message,true);return}
    }
    setMode(mode==='pen'?'select':'pen')
   }
   $('copyViewText').onclick=async()=>{
    const items=state.kind==='pptx'?state.data.items.filter(r=>+r.key.split('.')[0]===state.index):state.data.items
    const text=items.map(r=>r.text).filter(Boolean).join(state.kind==='xlsx'?'\t':' ')
    if(!text)return info('No selectable text on this view.')
    try{await navigator.clipboard.writeText(text);info('Copied visible text to clipboard.')}catch{info('Copy unavailable in this browser.',true)}
   }
  }else{
   $('undo').onclick=()=>travel(-1);$('redo').onclick=()=>travel(1)
   $('ink').oninput=e=>{
    if(mode==='date'){
     dateInk=e.target.value
     const date=changes()[picked]
     if(date?.kind==='date'){commit({...changes(),[picked]:{...date,color:dateInk}});paint()}
    }
    else color=e.target.value
   }
   if(!sheet){
    $('boxes').setAttribute('aria-pressed',String(state.showText))
    $('boxes').onclick=()=>{
     state.showText=!state.showText
     state.boxPreference=state.showText
     $('surface').classList.toggle('showPreviews',state.showText)
     $('boxes').setAttribute('aria-pressed',String(state.showText))
     $('paper').classList.toggle('showText',state.showText&&(editing()||mode==='region'))
    }
   }
   $('shapePick').onchange=e=>setMode(e.target.value||'select')
   $('shapePick').onpointerdown=e=>{
    if(e.currentTarget.value){e.preventDefault();setMode('select')}
   }
   $('addPic').onchange=async e=>{
    const s=state
    try{const img=await picture(e.target.files[0]);if(s===state){stamp=img;setMode('image')}}catch(err){info(err.message,true)}
    e.target.value=''
   }
   root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    const m=b.dataset.mode
    if(mode===m)return setMode('select')
    if(m==='sign')return signature(img=>{stamp=img;setMode('sign')})
    if(m==='image')return $('addPic').click()
    if(m==='watermark'||m==='sticky')return editorDialog(root,m,(note,ink)=>{label=note;color=ink;setMode(m)})
    setMode(m)
   })
  }
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>move(+b.dataset.page))
  adapt();toolbar();inspector();info(viewer?'Draw on a copy, zoom, search or copy text.':state.kind==='pdf'?'Select text to edit it.':'Click existing text or a cell, type and press Enter.')
 }
 const changes=()=>state.history[state.pos]
 const rotations=new WeakMap(),angles=()=>rotations.get(changes())||{}
 const currentCopies=new WeakSet()
 async function rotate(changesByPage){
  if(!apply(false))return
  const next={...angles()}
  for(const [key,delta] of Object.entries(changesByPage)){
   const i=state.kind==='docx'?0:key
   next[i]=((next[i]||0)+delta)%360
   if(state.kind==='docx')break
  }
  commit({...changes()},next)
  if(selected&&changes()[selected]?.removed)selected=null
  inspector()
  if(selected&&editing()&&!picked)await select(selected)
  else await paint(true)
  if(state.kind!=='pdf')info('View rotated. Save as PDF to keep the rotation. The Office file stays editable.')
 }
 function adapt(){
  desktop?.dispose()
  desktop=null
  if(isViewer())return
  desktop=desktopEditor({root,progress,s:state,tools,ic,esc,fmt,move,paint,printDocument,select,changes,
   makePreview:(item,angle)=>previewLayer(item,angle,changes(),activeMarks,drawMarks),
   open:file=>requestExit(()=>{choose(tool.id,false);load(file)}),
   apply:()=>apply(false),currentFile,replaceFile,rotate,
   turn:i=>angles()[i]||0,
   rotateFile:(file,pdf,sheets)=>currentCopies.has(file)?rotatedPDF(pdf,angles(),state.kind==='docx',sheets):pdf,
   save:()=>{saved=changes();record(tool.id,'download');toolbar()},
   exported:()=>record(tool.id,'download'),
   scale:value=>{if(apply(false)){state.zoom=S(value,.1,4);toolbar();paint()}},
   readPDF,render,browserJob,printSheets,workbookPDF})
 }
 async function currentFile(){
  const s=state,at=changes()
  const write=Object.keys(at).length||(s.kind==='docx'&&!isViewer()&&s.data.repairedDrawings)
  const result=write?await browserJob(documentTool(),[s.file],{edits:at}):s.file
  if(s!==state||at!==changes())throw Error('The document changed. Please try again.')
  const out=new File([result],s.file.name,{type:result.type})
  if(s.kind==='pdf')return rotatedPDF(out,angles())
  currentCopies.add(out)
  return out
 }
 async function replaceFile(file,index,position,outputKind='pdf',turns={}){
  const s=state
  const at=position==null?{}:s.history[position]
  const source=position==null?{tool:tools[editorMap[outputKind]],file}:snapshots.get(at)
  const kind=source.tool.editor
  const data=await browserJob(source.tool,[source.file],{page:kind==='pptx'?0:index},'inspect')
  if(state!==s)return
  revision++;viewToken++
  s.ocr.abort();s.releasePrint?.()
  selected=null;draft=null;mode='select';picked=null;searchQuery='';searchOpen=false
  tool=source.tool
  snapshots.get(changes()).index=s.index
  const history=s.history
  if(position==null){
   rotations.set(at,turns)
   history.splice(s.pos+1);history.push(at)
   if(history.length>101)history.shift()
   position=history.length-1
   snapshots.set(at,source)
   record(tool.id,'edit')
  }
  state={file:source.file,kind,index,count:data.count||data.layouts?.length||1,data,
   models:new Map([[index,data]]),showText:false,scanned:new Set(),sources:new Map(),
   preparing:null,reading:null,regions:0,ocr:new AbortController(),history,pos:position,
   zoom:s.zoom,busy:false,exportSize:s.exportSize}
  board()
  await paint(true)
  if(state?.file===source.file){thumbnails(state);scanPage()}
 }
 function toolbar(){
  const s=state,n=Object.keys(changes()).length+Object.values(angles()).filter(Boolean).length,viewer=isViewer()
  if($('undo')){$('undo').disabled=!draft&&s.pos===0;$('redo').disabled=!!draft||s.pos===s.history.length-1}
  desktop?.sync()
  $('zoom').textContent=Math.round(s.zoom*100)+'%'
  if($('changed'))$('changed').textContent=viewer&&!n?'View':n+' change'+(n===1?'':'s')
  $('fileStatus').textContent=viewer?fmt(s.file.size):draft?'Editing':saved===changes()?(n?'Local copy · '+fmt(s.exportSize):fmt(s.file.size)):'Changes applied'
  if($('sheetList'))$('sheetList').value=s.index
  $('counter').textContent=s.kind==='xlsx'?'Sheet '+(s.index+1)+' / '+s.count:s.kind==='docx'?'Document':(s.kind==='pdf'?'Page ':'Slide ')+(s.index+1)+' / '+s.count
  if($('earlier')){$('earlier').disabled=s.index===0;$('later').disabled=s.index===s.count-1}
  root.querySelectorAll('button[data-mode]').forEach(b=>{
   b.classList.toggle('active',b.dataset.mode===mode)
   b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  })
  if(!desktop||s.kind!=='docx')root.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',+b.dataset.page===s.index))
  if($('shapePick'))$('shapePick').value=['rect','arrow','line','circle'].includes(mode)?mode:''
  $('surface').dataset.mode=editing()?'edit':mode
  if($('ink'))$('ink').disabled=mode==='blank'
 }
 async function thumbnails(s){
  if(s.kind==='pptx')s.data.layouts.forEach((l,i)=>{
   const thumb=$('mini'+i);thumb.style.background=l.bg||'white';thumb.textContent=s.data.items.filter(r=>+r.key.split('.')[0]===i).map(r=>r.text).join(' ').slice(0,85)
  })
  if(s.kind!=='pdf'||(s.count===1&&$('mini0')?.dataset.fresh))return
  try{await readPDF(s.file,async d=>{
   s.pageSizes??=[]
   for(let i=0;i<d.numPages;i++){
    if(s!==state)return
    const p=await d.getPage(i+1)
    if(s!==state||!$('mini'+i))return
    const size=s.pageSizes[i]=p.getViewport({scale:1})
    // paint() already made the active thumbnail. Avoid decoding a full scan twice.
    if($('mini'+i).dataset.fresh)continue
    const c=await render(d,i+1,72*Math.min(260/size.width,2048/size.height))
    if(s!==state||!$('mini'+i))return
    if(!$('mini'+i).dataset.fresh)$('mini'+i).replaceChildren(c)
    desktop?.thumbnail(i)
   }
  })}catch{}
 }
 function currentItem(k){
  const data=state.data
  data.byKey??=new Map(data.items.map(r=>[r.key,r]))
  return data.byKey.get(k)||changes()[k]||(draft?.added&&draft.key===k?draft:null)}
 function editRecord(k){
  const r=currentItem(k)
  if(!r)return null
  return {...r,...changes()[k],...(k===selected?draft:null)}
 }
 function zoom(delta){if(!apply(false))return;state.zoom=delta?S(state.zoom+delta,desktop?.minZoom??.45,desktop?4:3):1;toolbar();paint()}
 let stamp,label
 function setMode(value){
  if(!apply(false))return
  mode=value;selected=null;picked=null
  if(mode==='highlight')color='#ffcc24'
  if(mode==='sign')color='#172845'
  if(mode==='pen')color=isViewer()?$('ink').value:'#262626'
  if(mode==='date')dateInk=null
  $('ink').value=mode==='blank'?'#000000':mode==='date'?paperInk(0,0):color
  info(({object:'Tap an object or draw a box around it. Drag the white corners to adjust.',region:'Click or drag to select an area. Adjust the corners, then click inside to edit.',select:'Select text or move an object.',date:'Click to match nearby text or choose a color.',edit:'Select text to edit it.',add:'Click on the page to add text.',pen:'Drag on the page to draw.',sign:'Click to place or drag to size your signature.',highlight:'Drag across text to highlight.',rect:'Drag on the page to make a rectangle.',erase:state.kind==='pdf'?'Click text or a mark to erase. Drag across text to remove entire text runs.':'Click text, a cell or a mark to erase. Drag over image text to remove it.',blank:state.kind==='pdf'?'Click text to fit a black box or drag to cover an area. Visual cover only.':'Drag to cover. Visual cover only.'})[mode]||'Click to place or drag to size.')
  toolbar();inspector();paint()
 }
 async function move(index){
  if(index<0||index>=state.count||!apply(false)){toolbar();return}
  selected=null;mode='select';picked=null
  const s=state,v=++revision
  info('Opening page…')
  try{
   if(s.kind==='xlsx'&&!s.models.has(index))s.models.set(index,await browserJob(documentTool(),[s.file],{page:index},'inspect'))
   if(s.kind==='pdf')await s.pages.get(index,changes())
   if(state!==s||revision!==v)return
   s.index=index;s.data=s.models.get(index)||s.data
   inspector();toolbar();await paint(true)
   if(state!==s||revision!==v)return
   info(s.kind==='pdf'?'Select text to edit it.':'Click existing text or a cell, type and press Enter.')
   scanPage()
   root.querySelector('[data-page="'+index+'"]')?.scrollIntoView({block:'nearest'})
  }catch(e){if(state===s&&revision===v)info(e.message,true)}
 }
 function commit(next,turns=angles()){
  rotations.set(next,turns)
  const s=state
  snapshots.set(next,snapshots.get(changes()))
  s.history.splice(s.pos+1);s.history.push(next);s.pos++
  if(s.history.length>101){s.history.shift();s.pos--}
  draft=null;toolbar();record(tool.id,'edit')
 }
 function apply(redraw=true){
  if(!draft)return true
  const e={...draft}
  if(state.kind==='pdf'&&!e.added&&!e.text.trim()){
   e.removed=true
  }
  if(state.kind==='xlsx'&&e.numeric&&(!e.text.trim()||!Number.isFinite(+e.text))){info('Enter a number or uncheck Save as number.',true);return false}
  if(e.added&&e.kind==='text'&&live)Object.assign(e,live.geometry())
  if(e.scan&&e.text==='')e.removed=true
  if(e.scan&&e.href&&live)e.linkBox=live.geometry()
  if(e.added&&!e.text.trim()){
   const next={...changes()};delete next[selected]
   if(changes()[selected])commit(next)
   draft=null;selected=picked=null
   if(redraw){inspector();paint()}
   return true
  }
  if(live&&state.kind==='pdf'&&!e.scan&&!e.added)Object.assign(e,live.geometry())
  if(state.kind==='pdf'&&((e.x!=null&&(e.x<0||e.x>=state.data.w))||(e.baseline!=null&&(e.baseline<1||e.baseline>state.data.h)))){info('Position the text within the page.',true);return false}
  if(e.size!==undefined&&!(+e.size>=1&&+e.size<=300)){info('Set the font size between 1 and 300.',true);return false}
  const next={...changes(),[selected]:e}
  const r=editRecord(selected)
  // Text moved out of a flowing paragraph needs a positioned object.
  if(live&&!r.added&&!r.address&&(state.kind!=='pdf'||r.scan)&&(r.angle||r.dx||r.dy||r.resizeScan)&&r.text){
   const key=state.index+'.add.'+(++revision)
   next[key]={...markFromField(r,live.geometry()),key}
   next[selected]={...(r.scan?r:{}),removed:true,text:'',href:''}
  }
  commit(next)
  if(redraw){
   selected=picked=null
   inspector();paint();info('Applied. Select any item to edit again.')
  }
  return true
 }
 async function travel(step){
  if(!state||state.busy)return
  picked=null
  if(step<0&&draft){draft=null;info('Draft reverted.')}
  else{
   const pos=state.pos+step;if(pos<0||pos>=state.history.length)return
   const snapshot=snapshots.get(state.history[pos])
   if(snapshot!==snapshots.get(changes())){
    const before=state
    before.busy=true;root.inert=true
    try{
     await progress.run(()=>replaceFile(snapshot.file,snapshot.index??0,pos))
     record(tool.id,step<0?'undo':'redo')
    }catch(err){info(err.message,true)}
    finally{before.busy=false;root.inert=false}
    return
   }
   state.pos=pos;draft=null;info(step<0?'Change undone.':'Change restored.')
  }
  record(tool.id,step<0?'undo':'redo')
  if(selected&&(!currentItem(selected)||changes()[selected]?.removed))selected=null
  toolbar();inspector();await paint()
 }
 async function select(k,offsets,group=null){
  if(isViewer()){selected=k;toolbar();inspector();await paint();return}
  if(!apply(false))return
  const source=$('paper').querySelector('[data-item="'+CSS.escape(k)+'"]')
  const stop=localSpinner($('paper').querySelector('.pendingArea')||source||$('paper').querySelector('[data-mark="'+CSS.escape(k)+'"]'))
  selected=k;picked=null;mode='edit';details=false;queuedGroup=group
  toolbar();inspector()
  try{
   await paint()
   if(!state||selected!==k)return
   const input=$('inlineValue')
   if(!input){if($('content')?.readOnly)info('Formula cells are read-only.');return}
   input.focus({preventScroll:true})
   if(input.isContentEditable){
    const range=document.createRange(),sel=getSelection()
    range.selectNodeContents(input);range.collapse(false)
    if(offsets){
     const walk=document.createTreeWalker(input,NodeFilter.SHOW_TEXT)
     let pos=0,node
     while((node=walk.nextNode())){
      if(offsets[0]>=pos&&offsets[0]<=pos+node.length)range.setStart(node,offsets[0]-pos)
      if(offsets[1]>=pos&&offsets[1]<=pos+node.length){range.setEnd(node,offsets[1]-pos);break}
      pos+=node.length
     }
    }
    sel.removeAllRanges();sel.addRange(range)
   }else input.setSelectionRange(input.value.length,input.value.length)
   input.scrollIntoView({block:'nearest',inline:'nearest'})
   info(group?group.keys.length+' editable items. Click any item or use Tab. OK finishes editing.':'Type directly. Press OK to apply or Escape to cancel.')
  }finally{stop()}
 }
 function update(prop,value,inline=false){
  const r=editRecord(selected);if(!r)return
  draft={...(r.scan||r.emptyCell?r:{}),text:r.text,...changes()[selected],...draft,[prop]:value}
  if(prop==='font'||prop==='bold'||prop==='italic')draft.stretch=1
  if(prop==='text'&&value)delete draft.removed
  if(state.kind==='xlsx'&&draft.numeric===undefined)draft.numeric=!!r.numeric
  if($('apply'))$('apply').disabled=false
  if(inline&&prop==='text')$('content').value=value
  if(r.address&&prop==='text'&&draft.numeric&&(!value.trim()||!Number.isFinite(+value))){
   draft.numeric=false;$('numeric').checked=false
  }
  if(live){
   const field=live.field
   if(!inline&&prop==='text'){if(field.isContentEditable)field.textContent=value;else field.value=value}
   if(['size','font','bold','italic','color'].includes(prop)){
    styleText(field,{[prop]:value})
    field.querySelectorAll('span').forEach(n=>styleText(n,{[prop]:value}))
   }
   live.refresh()
  }
  toolbar()
 }
 function inspector(){
  const target=$('props'),sheet=state.kind==='xlsx',pdf=state.kind==='pdf',r=selected&&editRecord(selected)
  target.hidden=!isViewer()&&!(r&&(details||r.readonly))
  if(!r){formatting.hide();details=false}
  if(isViewer()){
   const items=state.kind==='pptx'?state.data.items.filter(x=>+x.key.split('.')[0]===state.index):state.data.items
   const q=searchQuery.trim().toLowerCase()
   const hits=q?items.filter(x=>(x.text||'').toLowerCase().includes(q)).slice(0,40):[]
   target.innerHTML=`<h3>Document viewer</h3>
   <div class="helper">${ic('search',24)}<strong>${esc(state.file.name)}</strong><p>${esc(state.kind.toUpperCase())} · ${esc(fmt(state.file.size))} · ${state.count} ${sheet?'sheets':pdf?'pages':state.kind==='pptx'?'slides':'document'}</p></div>
   ${q?`<h4>Matches (${hits.length})</h4><div style="display:grid;gap:6px;margin:8px 0 14px">${hits.length?hits.map(x=>`<button type="button" class="run" data-hit="${esc(x.key)}">${esc((x.text||'').slice(0,90))}</button>`).join(''):'<p class="note">No matches on this view.</p>'}</div>`:''}
   ${r?`<div class="propHead"><h4>Selected text</h4>${btn('unselect','close','','Clear')}</div><pre style="white-space:pre-wrap;font-size:13px;background:var(--float);padding:10px;border-radius:8px;border:1px solid var(--line);max-height:180px;overflow:auto">${esc(r.text)}</pre><button class="secondary" id="copySel" style="width:100%;margin-top:8px">Copy selected text</button>`:''}
   <button class="primary" id="propEdit" style="width:100%;margin-top:14px">${ic('edit',17)} Open in Editor</button>
   <p class="note">100% on-device viewing. Nothing leaves your browser.</p>`
   target.querySelectorAll('[data-hit]').forEach(b=>b.onclick=()=>select(b.dataset.hit))
   if($('unselect'))$('unselect').onclick=()=>{selected=null;inspector();paint()}
   if($('copySel'))$('copySel').onclick=async()=>{try{await navigator.clipboard.writeText(r.text||'');info('Copied selected text.')}catch{info('Copy unavailable.',true)}}
   $('propEdit').onclick=openEditor
   return
  }
  if(!r){
   target.innerHTML=`<h3>${sheet?'Cell properties':'Properties'}</h3><div class="helper">${ic(mode==='sign'||mode==='pen'?'pen':mode==='highlight'?'high':mode==='rect'?'rect':'edit',24)}<strong>${editing()?(sheet?'Select a cell':'Select text'):mode==='add'?'Place text':mode==='erase'?'Erase':mode==='region'?'Select':'Draw on the page'}</strong><p>${editing()?'Click '+(sheet?'a cell':'the text')+' to edit. Apply changes as often as you like.':mode==='add'?'Click anywhere on the page, then type your text.':mode==='erase'?(pdf?'Click text or a mark to erase it. Drag over a scan to reconstruct the background.':'Click text or a mark to remove it. Drag over image text to erase it.'):mode==='region'?'Click or drag on the page, adjust the white corners and click inside to type.':mode==='blank'?'Visual cover only. Underlying data may remain.':'Click to place or drag to size. Use Undo to remove it.'}</p></div><p class="note">${esc(tool.details)}</p><p class="note">Download a copy before leaving. Marks are visual overlays. Review Office placement after export.</p>`
   return
  }
  const fontOptions=[...new Set(['',r.font,...faces].filter(x=>x!=null))]
  target.innerHTML=`<div class="propHead"><h3>${r.address?esc(r.address):'Edit text'}</h3>${btn('unselect','close','','Deselect')}</div>
   <label class="field">${r.readonly?'Formula':'Content'}<textarea id="content" rows="3" ${r.readonly?'readonly':''}>${esc(r.text)}</textarea></label>
   ${r.readonly?'<p class="note">Formula cells are read-only.</p>':r.address?`<label class="number"><input type="checkbox" id="numeric" ${r.numeric?'checked':''}> Save as number</label>`:''}
   ${r.readonly?'':`
   <label class="field">Font<select id="font">${fontOptions.map(x=>`<option value="${esc(x)}" ${x===(r.font||'')?'selected':''}>${esc(x||'Inherit')}</option>`).join('')}</select></label>
   <div class="wrow"><label class="field">Size (pt)<input type="number" min="1" max="300" step=".1" id="size" value="${esc(r.size||'')}" placeholder="Auto"></label><label class="field">Color<input id="wColor" type="color" value="${esc(r.color||'#24273a')}"></label></div>
   <div class="wrow weights">${['bold','italic'].map(name=>`<button id="${name}" aria-pressed="${!!r[name]}" class="${r[name]?'active':''}">${name==='bold'?'<b>Bold</b>':'<em>Italic</em>'}</button>`).join('')}</div>
   ${pdf?`<div class="wrow"><label class="field">Left<input type="number" id="left" step="1" value="${Math.round(r.x)}"></label><label class="field">Baseline<input type="number" id="base" step="1" value="${Math.round(r.baseline)}"></label></div>`:''}`}
   ${r.readonly?'':`<button class="primary" id="apply" ${draft?'':'disabled'}>${ic('check',18)} Apply changes</button><button class="reset" id="resetText">${r.added?'Delete text':'Reset'}</button>`}
   <p class="note">${pdf?'Review the exported layout. Edited pages are flattened with a basic Latin search layer.':'Changes stay in this tab until you download a copy.'}</p>`
  $('unselect').onclick=()=>{if(r.readonly)finishText();else{details=false;target.hidden=true;live?.field.focus({preventScroll:true});formatting.schedule()}}
  if(r.readonly)return
  $('apply').insertAdjacentHTML('beforebegin',moreTextTools())
  for(const button of target.querySelectorAll('[data-format]'))button.onclick=()=>formatAction(button.dataset.format)
  $('content').oninput=e=>{if(pdf&&!r.scan)e.target.value=e.target.value.replace(/\n/g,' ');update('text',e.target.value)}
  $('apply').onclick=()=>apply()
  $('resetText').onclick=()=>{
   const next={...changes()};delete next[selected]
   if(changes()[selected])commit(next)
   draft=null;if(r.added)selected=picked=null;toolbar();inspector();paint();info(r.added?'Text removed.':'Original restored.')
  }
  if($('numeric'))$('numeric').onchange=e=>update('numeric',e.target.checked)
  for(const [id,prop] of [['size','size'],['font','font'],['wColor','color'],['left','x'],['base','baseline']]){
   if($(id))$(id).oninput=e=>update(prop,e.target.type==='number'?Number(e.target.value):e.target.value)
  }
  for(const k of ['bold','italic'])$(k).onclick=()=>{
   const value=!editRecord(selected)[k];$(k).classList.toggle('active',value);$(k).setAttribute('aria-pressed',value);update(k,value)
  }
 }
 function styleText(node,r){
  if(r.font)node.style.fontFamily=r.font
  if(r.size)node.style.fontSize=r.size+'px'
  if(r.color)node.style.color=r.color
  if(r.bg&&r.bg!=='rgba(0, 0, 0, 0)'&&r.bg!=='transparent')node.style.backgroundColor=r.bg
  if(r.bold!=null)node.style.fontWeight=r.bold?'bold':'normal'
  if(r.italic!=null)node.style.fontStyle=r.italic?'italic':'normal'
 }
 function captureStyles(b,r){
  const cs=getComputedStyle(b),rgbToHex=s=>{
   const m=s&&s.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
   return m?'#'+[m[1],m[2],m[3]].map(n=>(+n).toString(16).padStart(2,'0')).join(''):null
  }
  const sz=parseFloat(cs.fontSize),wt=parseInt(cs.fontWeight,10)
  return {
   font:r.font||cs.fontFamily.split(',')[0].replace(/['"]/g,'').trim(),
   size:r.size||(Number.isFinite(sz)?+sz.toFixed(1):undefined),
   color:r.color||rgbToHex(cs.color)||'#171922',
   bg:r.bg||(cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent'?cs.backgroundColor:undefined),
   bold:r.bold!=null?r.bold:(Number.isFinite(wt)?wt>=600:cs.fontWeight==='bold'),
   italic:r.italic!=null?r.italic:cs.fontStyle==='italic'
  }
 }
 // A native Office run remains in the paragraph flow. Its XML key stays
 // unchanged even when a line wraps or only part of the run is selected.
 function textNode(key){
  const r=editRecord(key),native=!r.scan
  const b=document.createElement(native?'span':'button')
  b.dataset.item=key
  if(native){
   b.tabIndex=0;b.setAttribute('role','button')
   b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(key)}}
  }else b.type='button'
  b.textContent=r.text||' '
  const hit=searchQuery.trim()&&(r.text||'').toLowerCase().includes(searchQuery.trim().toLowerCase())
  b.className='piece'+(selected===key||hit?' selected':'')+(changes()[key]?' revised':'')
  b.title=r.readonly?'Read-only formula':'Edit text';styleText(b,r)
  if(r.address&&r.angle&&selected!==key)b.style.transform='rotate('+r.angle+'deg)'
  if(r.parts?.length>1&&r.text===currentItem(key).text){
   b.replaceChildren()
   for(const part of r.parts){
    const span=document.createElement('span')
    span.textContent=part.text;styleText(span,{...part,...changes()[key]});b.append(span)
   }
  }
  b.setAttribute('aria-label',(r.readonly?'Formula ':'Edit ')+(r.address?r.address+' ':'')+(r.text||'empty text').slice(0,80))
  b.onclick=e=>{
   const sel=getSelection()
   let offsets
   if(native&&sel?.rangeCount&&!sel.isCollapsed&&b.contains(sel.anchorNode)&&b.contains(sel.focusNode)){
    const range=sel.getRangeAt(0),prefix=document.createRange()
    prefix.selectNodeContents(b);prefix.setEnd(range.startContainer,range.startOffset)
    const start=prefix.toString().length
    offsets=[start,start+range.toString().length]
   }
   if(native&&!offsets&&e.detail){
    const point=document.caretPositionFromPoint?.(e.clientX,e.clientY)
    const caret=point?null:document.caretRangeFromPoint?.(e.clientX,e.clientY)
    const node=point?.offsetNode||caret?.startContainer
    if(node&&b.contains(node)){
     const prefix=document.createRange()
     prefix.selectNodeContents(b);prefix.setEnd(node,point?.offset??caret.startOffset)
     offsets=[prefix.toString().length,prefix.toString().length]
    }
   }
   select(key,offsets)
  }
  return b
 }
 function editOfficeRun(b,r){
  // Keep inherited Word styles in the XML. A text edit must not write CSS pixels as points.
  b.id='inlineValue'
  b.contentEditable='plaintext-only'
  b.setAttribute('aria-label','Edit document text');b.setAttribute('role','textbox')
  b.spellcheck=false;if(!r.text)b.textContent=""
  b.onclick=null
  b.oninput=()=>{
   update('text',b.textContent,true)
  }
  b.onbeforeinput=e=>{if(['insertParagraph','insertLineBreak'].includes(e.inputType)){e.preventDefault();apply()}}
  b.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();finishText()}
  }
  b.onpaste=e=>{
   e.preventDefault()
   const text=e.clipboardData.getData('text/plain').replace(/[\r\n]+/g,' ')
   const sel=getSelection()
   if(!sel.rangeCount||!b.contains(sel.anchorNode)||!b.contains(sel.focusNode))return
   const range=sel.getRangeAt(0),node=document.createTextNode(text)
   range.deleteContents();range.insertNode(node);range.setStartAfter(node);range.collapse(true)
   sel.removeAllRanges();sel.addRange(range);b.oninput()
  }
 }
 let live=null,details=false,regionId=0,queuedGroup=null,openingGroup=null
 const editKeys=()=>isViewer()?[]:openingGroup?.keys||(selected?[selected]:[])
 function mountFields(paper){
  const group=openingGroup
  const fields=editKeys().map(key=>inlineField(paper,key)).filter(Boolean)
  if(!fields.length)return
  const multi=fields.length>1
  if(multi){
   const area=document.createElement('div')
   area.className='editingArea'
   const {x,y,w,h}=group.box
   Object.assign(area.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
   paper.append(area)
  }
  function activate(item){
   if(live===item)return true
   if(live){
    if(!apply(false)){live.field.focus({preventScroll:true});return false}
    live.ring.hidden=true;live.ring.removeAttribute('id');live.field.removeAttribute('id')
   }
   selected=item.key;live=item
   item.ring.hidden=false;item.ring.id='selectionRing';item.field.id='inlineValue'
   if(multi)inspector()
   const style=item.style()
   if(!$('size').value)$('size').value=style.size
   if(!$('font').value){
    if(![...$('font').options].some(o=>o.value===style.font))$('font').add(new Option(style.font,style.font))
    $('font').value=style.font
   }
   item.refresh();formatting.show(item.ring,style)
   return true
  }
  if(multi)fields.forEach((item,i)=>{
   item.field.classList.add('batchField')
   item.field.onfocus=()=>activate(item)
   item.field.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return
    e.preventDefault()
    fields[(i+(e.shiftKey?-1:1)+fields.length)%fields.length].field.focus()
   })
  })
  activate(fields.find(f=>f.key===selected)||fields[0])
 }
 const formatting=formatBar({root,faces,esc,signal:controller.signal,run:formatAction,drag:dragText})
 function finishText(){
  if(!apply(false))return
  selected=picked=null;inspector();toolbar();paint()
 }
 function markFromField(r,box){
  const paper=$('paper'),{x,y,w,h}=box,style=live.style()
  const layout=r.scan?.layout,first=layout?.lines[0],boxWidth=first?r.scan.box.w*layout.width:w
  const left=first?(first.x-r.scan.box.x*layout.width)*w/boxWidth:0
  const top=first?(first.baseline-r.scan.box.y*layout.height)*h/(r.scan.box.h*layout.height):h/(2*r.text.split('\n').length)+.34*style.size
  return {...style,kind:'text',added:true,text:r.text,page:state.index,x:x+left,y,w:w-left,h,baseline:y+top,stretch:first?.scale||r.stretch||1,
   angle:r.angle||0,href:r.href,W:paper.offsetWidth,H:paper.offsetHeight}
 }
 function formatAction(action,value){
  if(!live||!selected)return
  const r=editRecord(selected),{field,geometry}=live
  if(action==='duplicate'&&!r.text.trim())return info('Enter text before duplicating.',true)
  if(action==='ok')return finishText()
  if(action==='settings'){
   details=!details;$('props').hidden=!details
   if(details)$('props').scrollTop=0

   formatting.schedule();return
  }
  if(action==='link'){
   return hyperlink(root,r.href,url=>{update('href',url);field.focus({preventScroll:true})})
  }
  if(action==='duplicate'&&r.address){
   const [,col,start]=r.address.match(/^([A-Z]+)(\d+)$/)
   let address,key,dest
   for(let row=+start+1;row<=1048576;row++){
    address=col+row;key=state.index?state.index+'.'+address:address
    dest=editRecord(key)
    if(!dest?.text&&!dest?.readonly&&!dest?.href)break
   }
   if(!key||dest?.text||dest?.readonly||dest?.href)return info('No empty cell below this one.',true)
   const copy={...live.style(),key,address,emptyCell:!dest||!!dest.emptyCell,text:r.text,numeric:r.numeric,href:r.href,angle:r.angle}
   if(!apply(false))return
   commit({...changes(),[key]:copy})
   return select(key)
  }
  if(action==='duplicate'){
   const key=state.index+'.add.'+(++revision)
   const m=markFromField(r,geometry())
   const next=shift(m,6,m.baseline+m.h*1.6>m.H?-m.h-5:m.h+5,m.W,m.H)
   if(!apply(false))return
   commit({...changes(),[key]:{...next,key}})
   return select(key)
  }
  if(action==='delete'){
   const next={...changes()}
   if(r.added)delete next[selected]
   else next[selected]={...(r.scan?r:{}),text:'',removed:true,numeric:false,href:''}
   selected=picked=null;commit(next);inspector();return paint()
  }
  if(action==='left'||action==='right'){
   const a=(r.angle||0)+(action==='left'?-15:15)
   update('angle',r.address?S(a,-90,90):a%360)
  }
  if(action==='weight'){
   for(const [i,key] of ['bold','italic'].entries()){
    const enabled=value[i]==='1'
    $(key).classList.toggle('active',enabled);$(key).setAttribute('aria-pressed',enabled);update(key,enabled)
   }
  }
  if(['font','size','color'].includes(action)){
   $(action==='color'?'wColor':action).value=value
   update(action,action==='size'?+value:value)
  }
  if(action!=='color')field.focus({preventScroll:true})
 }
 function dragText(e,corner){
  if(!live||e.button!==0)return
  e.preventDefault();e.stopPropagation()
  const current=live,paper=$('paper'),z=+paper.dataset.zoom||1
  const handle=e.currentTarget===live.ring?e.target:e.target.closest('button')
  const start=current.geometry(),size=current.style().size,r=editRecord(selected)
  const angle=(+paper.dataset.angle||0)*Math.PI/180
  const move=corner==='move',west=corner.includes('w'),north=corner.includes('n')
  const last=draft
  handle.setPointerCapture(e.pointerId)
  handle.onpointermove=ev=>{
   if(!live||live!==current)return
   const u=(ev.clientX-e.clientX)/z,v=(ev.clientY-e.clientY)/z
   const dx=u*Math.cos(angle)+v*Math.sin(angle),dy=v*Math.cos(angle)-u*Math.sin(angle)
   const {x,y,w,h}=start,W=paper.offsetWidth,H=paper.offsetHeight
   if(move){
    const left=S(x+dx,0,Math.max(0,W-w)),top=S(y+dy,0,Math.max(0,H-h))
    if(r.resizeScan)update('resizeScan',{...start,x:left,y:top})
    else if(r.x!=null&&!r.scan){
     update('x',left);update('baseline',r.baseline+top-y)
     if($('left')){$('left').value=Math.round(left);$('base').value=Math.round(r.baseline+top-y)}
    }else{
     update('dx',(r.dx||0)+left-x);update('dy',(r.dy||0)+top-y)
    }
   }else{
    const rad=(r.angle||0)*Math.PI/180
    const du=(west?-1:1)*(dx*Math.cos(rad)+dy*Math.sin(rad))
    const dv=(north?-1:1)*(dy*Math.cos(rad)-dx*Math.sin(rad))
    const factor=1+(Math.abs(du)>Math.abs(dv)?du/Math.max(1,w):dv/Math.max(1,h))
    const next=S(Math.round(size*factor*10)/10,1,300)
    $('size').value=next;update('size',next)
    if(r.entryWidth){
     update('entryWidth',r.entryWidth*next/size);update('entryHeight',r.entryHeight*next/size)
    }
    if(r.scan){
     const ratio=next/size
     update('resizeScan',{x:x+(west?w*(1-ratio):0),y:y+(north?h*(1-ratio):0),w:w*ratio,h:h*ratio})
    }else if(r.x!=null){
     const ratio=next/size
     update('x',S(x+(west?w*(1-ratio):0),0,W-1))
     update('baseline',S(y+(north?h*(1-ratio):0)+(r.baseline-y)*ratio,1,H))
    }
   }
  }
  handle.onpointercancel=()=>{draft=last;inspector();paint()}
  handle.onpointerup=ev=>{
   handle.onpointermove=handle.onpointerup=handle.onpointercancel=null
   if(r.address&&move&&draft!==last){
    // A worksheet value belongs to an address. Never overwrite another cell.
    const bounds=current.ring.getBoundingClientRect()
    const hits=document.elementsFromPoint(bounds.left+bounds.width/2,bounds.top+bounds.height/2)
    const dest=hits.map(n=>n.closest('td')?.querySelector('[data-item]')?.dataset.item).find(k=>k&&k!==selected)
    const target=dest&&editRecord(dest)
    draft=last
    if(!target||target.readonly||target.text||target.href){
     info('Drop on an empty cell to move this value.',true);inspector();paint();return
    }
    const copy={...target,...current.style(),text:r.text,numeric:r.numeric,href:r.href,angle:r.angle,removed:false}
    commit({...changes(),[selected]:{text:'',numeric:false,href:''},[dest]:copy})
    select(dest)
   }
  }
 }
 function inlineField(paper,key){
  const r=editRecord(key)
  if(!r||!editing()||r.readonly||isViewer())return
  const b=paper.querySelector('[data-item="'+CSS.escape(key)+'"]')
  if(!b&&!r.added)return
  const native=!r.added&&!r.scan&&state.kind!=='pdf'
  const field=native?b:document.createElement('textarea')
  const z=+paper.dataset.zoom||1
  const local=node=>localRect(node.getBoundingClientRect(),paper.getBoundingClientRect(),+paper.dataset.angle,z)
  const cap=native?captureStyles(b,r):r
  const scanBox=r.scan&&local(b)
  const ctx=document.createElement('canvas').getContext('2d')
  if(native)editOfficeRun(b,r)
  else{
   if(b)b.style.visibility='hidden'
   field.id='inlineValue';field.className='inPlace';field.spellcheck=false
   field.wrap='off';field.value=r.text;field.ariaLabel='Edit document text'
   paper.append(field)
   field.oninput=()=>update('text',field.value,true)
   field.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey||(!e.shiftKey&&!field.value.includes('\n')))){
     e.preventDefault();e.stopPropagation();finishText()
    }
   }
  }
  const ring=selectionFrame(z)
  ring.onpointerdown=e=>{if(e.target.dataset.corner)dragText(e,e.target.dataset.corner)}
  paper.append(ring)
  const style=()=>{
   const a=editRecord(key)
   return {font:a.font||cap.font||'Arial',size:+a.size||cap.size||12,color:a.color||cap.color||'#222222',bold:a.bold??cap.bold,italic:a.italic??cap.italic}
  }
  const geometry=()=>{
   const a=editRecord(key),f=style()
   if(native){
    const t=field.style.transform
    field.style.transform='none'
    const box=local(field);field.style.transform=t
    return {...box,x:box.x+(a.dx||0),y:box.y+(a.dy||0)}
   }
   if(a.resizeScan)return a.resizeScan
   if(scanBox)return {...scanBox,x:scanBox.x+(a.dx||0),y:scanBox.y+(a.dy||0)}
   ctx.font=fontCSS(f)
   const lines=a.text.split('\n')
   const measured=lines.reduce((w,s)=>Math.max(w,ctx.measureText(s).width),0)
   return {x:a.x,y:a.baseline-f.size*.94,w:Math.max(a.entryWidth||3,measured*(a.stretch||1)),h:Math.max(a.entryHeight||0,f.size*1.2*lines.length)}
  }
  function refresh(){
   const a=editRecord(key),f=style()
   const angle='rotate('+(a.angle||0)+'deg)'
   if(native){
    if(!a.address&&(a.dx||a.dy||a.angle))field.style.display='inline-block'
    field.style.transform='translate('+(a.dx||0)+'px,'+(a.dy||0)+'px) '+angle
   }
   const {x,y,w,h}=geometry()
   const pos={left:x+'px',top:y+'px',width:w+'px',height:h+'px',transform:angle}
   // Tiny text still needs room for four distinct touch targets.
   const padX=Math.max(0,25/z-w)/2,padY=Math.max(0,24/z-h)/2
   Object.assign(ring.style,{left:x-padX+'px',top:y-padY+'px',width:w+2*padX+'px',height:h+2*padY+'px',transform:angle})
   if(!native){
    const lines=(a.text||'').split('\n')
    ctx.font=fontCSS(f)
    const layout=a.scan?.layout,first=layout?.lines[0]
    const sy=layout?h/(layout.height*a.scan.box.h):1
    const sx=layout?w/(layout.width*a.scan.box.w):1
    const inset=first?Math.max(0,(first.x-layout.width*a.scan.box.x)*sx):0
    const lineH=a.entryHeight?f.size*1.2:layout&&lines.length>1&&layout.lines.length===lines.length?
     (layout.lines.at(-1).baseline-first.baseline)*sy/(lines.length-1):h/lines.length
    const wide=lines.reduce((w,s)=>Math.max(w,ctx.measureText(s).width),1)
    const stretch=a.scan?Math.min(first?.scale||a.stretch||1,(w-inset)/wide):a.stretch||1
    const textW=(w-inset)/Math.max(.01,stretch)+2
    const top=first?y+(first.baseline-a.scan.box.y*layout.height)*sy-lineH/2-.34*f.size:y
    styleText(field,f)
    Object.assign(field.style,pos,{width:textW+'px',top:top+'px',height:Math.max(h,lineH*lines.length+1)+'px',lineHeight:lineH+'px',transformOrigin:'center',left:(x+inset+textW*(stretch-1)/2)+'px',transform:angle+' scaleX('+stretch+')'})
   }
   formatting.sync(f);formatting.schedule()
  }
  const entry={ring,field,style,geometry,refresh,key}
  field.dataset.editKey=key
  field.removeAttribute('id')
  ring.removeAttribute('id')
  ring.hidden=true
  refresh()
  return entry
 }
 function loadingFeedback(){
  const host=root.querySelector('.canvasFrame')
  if(!host)return
  const badge=document.createElement('div')
  badge.className='loadBadge'
  badge.setAttribute('role','status')
  badge.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48"><path fill="currentColor" d="M42 24C42 1 6 0 4 24C3 35 12 44 24 44C13 44 5 35 6 24C9 4 36 7 36 24A3 3 0 0 0 42 24Z"/></svg>Loading…'
  host.append(badge)
  const painted=new Promise(resolve=>requestAnimationFrame(resolve))
  return partial=>painted.then(start=>setTimeout(()=>{
   if(!host.isConnected)return
   badge.remove()
   const toast=document.createElement('div')
   toast.className='loadToast'
   toast.setAttribute('role','status')
   toast.innerHTML=ic(partial?'edit':'check',17)
   toast.append(partial?'File opened. Use Select for missed text.':'Document ready')
   const flash=document.createElement('div')
   flash.className='paperFlash'
   host.append(flash,toast)
   setTimeout(()=>flash.remove(),380)
   setTimeout(()=>toast.remove(),2400)
  },Math.max(0,900-(performance.now()-start))))
 }
 function pictures(s,index=s.index){
  return (s.kind==='docx'?s.data.layout:s.kind==='pptx'?s.data.layouts[index].pictures:[]).filter(p=>p.image&&!p.overlay)
 }
 function pageRows(s,index=s.index,model=s.data){
  return model.items.filter(r=>s.kind!=='pptx'||+r.key.split('.')[0]===index)
 }
 function paperHasArea(){return !!$('paper')?.querySelector('.pendingArea,.graphicFrame')}
 function updateScanUI(s){
  if(state!==s)return
  const reading=s.reading===s.index||s.regions>0
  $('paper').setAttribute('aria-busy',String(reading))
 }
 async function scanSource(s,part){
  if(!part)return s.cache?.base
  if(!s.sources.has(part.image)){
   const bitmap=await createImageBitmap(part.image)
   try{s.sources.set(part.image,sourceCanvas(bitmap))}finally{bitmap.close()}
  }
  return s.sources.get(part.image)
 }
 function addRegion(s,slot,box,text='',color='#1e2436',cellId,layout,model=s.data,index=s.index){
  const pdf=s.kind==='pdf'
  const slide=s.kind==='pptx'?pictures(s,index).find(p=>p.slot===slot):null
  const frame=pdf||slide?null:$('paper').querySelector('[data-slot="'+slot+'"]')
  const W=pdf?model.w:slide?slide.w:frame.offsetWidth,H=pdf?model.h:slide?slide.h:frame.offsetHeight
  const x=box.x*W,y=box.y*H,w=box.w*W,h=box.h*H
  const lineCount=Math.max(1,(text||'').split('\n').length)
  const size=+Math.max(1,Math.min(300,layout?layout.lines[0].size*H/layout.height:(h/lineCount)*1.23)).toFixed(1)
  const key=index+'.scan.'+slot+'.'+(++regionId)
  const r={key,text,x,y,w,h,size,baseline:layout?layout.lines[0].baseline*H/layout.height:y+h,font:'Arial',color,ops:[],page:index,scan:{slot,box,size,cellId,layout,color}}
  if(!layout&&text){
   const ctx=document.createElement('canvas').getContext('2d');ctx.font=fontCSS(r)
   const natural=Math.max(1,...text.split('\n').map(l=>ctx.measureText(l).width))
   r.stretch=S(w/natural,.5,1.25)
  }
  model.items.push(r);model.byKey?.set(key,r)
  return r
 }
 // One queue per open document. A page jump reprioritizes the next job,
 // without cancelling, reprocessing, or painting over the active page.
 async function scanPage(){
  const s=state
  if(!s)return
  updateScanUI(s)
  if(s.preparing)return s.preparing
  const viewer=isViewer(),pdf=s.kind==='pdf',signal=s.ocr.signal
  if(viewer&&!pdf)return
  const active=()=>s===state&&!signal.aborted
  const pending=new Set()
  if(viewer)pending.add(s.index)
  else for(let i=0;i<s.count;i++)if(!s.scanned.has(i))pending.add(i)
  if(!pending.size||(viewer&&s.scanned.has(s.index)))return
  let scanner,language,partial=false
  async function run(doc){
   while(active()&&pending.size){
    const index=pending.has(s.index)?s.index:pending.values().next().value
    pending.delete(index)
    try{
     if(s.kind==='xlsx'){
      if(!s.models.has(index)){
       const sheet=await browserJob(documentTool(),[s.file],{page:index},'inspect')
       if(active()&&!s.models.has(index))s.models.set(index,sheet)
      }
     }else{
      const model=pdf?await s.pages.inspect(doc,index):s.data
      if(!active())return
      const parts=pdf?(model.hasScanImage?[null]:[]):pictures(s,index)
      if(parts.length){
       const lang=ocrLanguage(pageRows(s,index,model).map(r=>r.text).join(' '))
       if(lang!==language||!scanner){scanner?.close();language=lang;scanner=pageScanner(signal,lang)}
       const base=pdf?(await s.pages.get(index,changes(),doc)).base:null
       if(!active())return
       await scanModel(s,index,model,parts,base,scanner,signal)
       if(!pageRows(s,index,model).some(r=>r.text?.trim()))partial=true
      }
     }
     s.scanned.add(index)
    }catch{
     if(!active())return
     partial=true
     scanner?.close();scanner=null
     if(index===s.index)info('Some text could not be detected. Use Select to mark it manually.',true)
    }finally{
     if(active()){s.reading=null;updateScanUI(s)}
    }
    if(viewer&&!s.scanned.has(s.index)&&s.index!==index)pending.add(s.index)
    if(pending.size)await new Promise(resolve=>setTimeout(resolve,0))
   }
  }
  const needsDocument=pdf&&[...pending].some(i=>!s.models.has(i))
  const work=Promise.resolve().then(()=>needsDocument?readPDF(s.file,run):run()).then(()=>partial,()=>true).finally(()=>{
   scanner?.close()
   if(s.preparing===work)s.preparing=null
  })
  s.preparing=work
  return work
 }
 async function scanModel(s,index,model,parts,base,scanner,signal){
  const pdf=s.kind==='pdf'
  const hasText=pageRows(s,index,model).some(r=>!r.scan&&r.text?.trim())
  let count=0
  for(const part of parts){
   const source=base||await scanSource(s,part)
   if(signal.aborted||s!==state||!source)return
   if(part&&hasText&&(source.width<96||source.height<28))continue
   const displayWidth=s.kind==='docx'?$('paper').querySelector('[data-slot="'+part.slot+'"]')?.offsetWidth||source.width:0
   if(s.reading!==index){
    s.reading=index
    updateScanUI(s)
    if(index===s.index)info('Preparing text on this device…')
   }
   const words=await scanner.read(source,displayWidth)
   // Finish a scan against its own model even if the scroll position
   // changed while the worker was reading it.
   if(signal.aborted||s!==state)return
   const slot=part?.slot??-1
   // A rescan only replaces untouched automatic regions.
   if(!words.length)continue
   model.items=model.items.filter(r=>!(r.auto&&r.page===index&&r.scan.slot===slot&&!s.history.some(h=>h[r.key])&&selected!==r.key))
   model.byKey=null
   const rows=pageRows(s,index,model)
   for(const {box,text,color,cellId,layout} of words){
    const cx=box.x+box.w/2,cy=box.y+box.h/2
    if(rows.some(r=>{
     if(!r.scan)return s.kind==='pdf'&&contains(r,cx*model.w,cy*model.h,2)
     const b=r.scan.box
     return r.scan.slot===slot&&cx>=b.x&&cx<=b.x+b.w&&cy>=b.y&&cy<=b.y+b.h
    }))continue
    rows.push(addRegion(s,slot,box,text,color,cellId,layout,model,index));rows.at(-1).auto=true;count++
   }
  }
  if(pdf&&index!==s.index)desktop?.refreshPreview(index)
  if(count&&!draft&&!selected&&s===state&&index===s.index&&!paperHasArea()&&editing())await paint()
  if(isViewer()&&s===state&&index===s.index){inspector();info(count?'Text ready to select or copy.':'Draw on a copy or open the editor.');return}
  if(s!==state||index!==s.index)return
  info(count||pageRows(s).length?'Click a detected word to edit or choose Erase. Check scanned text before saving.':'Use Select and drag around the words in your picture.')
 }
 function scanPicture(s,part){
  const wrap=document.createElement('div')
  wrap.className='scanPicture';wrap.dataset.slot=part.slot
  const original=s.sources.get(part.image)
  if(!original){
   if(!urls.has(part.image))urls.set(part.image,URL.createObjectURL(part.image))
   const img=new Image();img.src=urls.get(part.image);img.alt='Document image';img.draggable=false
   img.onload=()=>{if(wrap.isConnected&&!editing()&&s.kind==='docx'&&$('paper').querySelector('.overlay')?.height!==$('paper').offsetHeight)paint()}
   wrap.append(img)
   return wrap
  }
  const edits=Object.values(changes()).filter(r=>r.scan&&r.scan.slot===part.slot&&r.page===s.index)
  const active=editKeys().map(editRecord).filter(r=>r?.scan?.slot===part.slot)
  if(active.length){
   const others=edits.filter(e=>!active.some(r=>r.key===e.key))
   wrap.append(renderPicture(original,[...others,...active.map(r=>({...r,removed:true}))]))
  }else wrap.append(edits.length?renderPicture(original,edits):original)
  for(const t of s.data.items){
   if(!t.scan||t.scan.slot!==part.slot||t.page!==s.index||changes()[t.key]?.removed)continue
   const b=textNode(t.key),box=t.scan.box
   b.textContent='';b.classList.add('recognized')
   if(t.scan.cellId)b.dataset.cell=part.slot+'-'+t.scan.cellId
   if(/^[☐☑☒]$/.test((t.text||'').trim())){
    b.classList.add('checkboxCell')
    b.setAttribute('role','checkbox')
    b.setAttribute('aria-checked',String(t.text.trim()!=='☐'))
   }
   Object.assign(b.style,{left:box.x*100+'%',top:box.y*100+'%',width:box.w*100+'%',height:box.h*100+'%'})
   wrap.append(b)
  }
  return wrap
 }
 function officePaper(s,paper){
  function imageNode(src){
   if(!urls.has(src))urls.set(src,URL.createObjectURL(src))
   const img=document.createElement('img');img.alt='Embedded picture';img.src=urls.get(src);img.draggable=false;return img
  }
  const groups={}
  for(const r of s.data.items){
   if(r.scan)continue
   let [page,n]=r.key.split('.')
   if(s.kind==='pptx'&&+page!==s.index)continue
   ;(groups[n]??=[]).push(r.key)
  }
  const seen=new Set()
  function paragraph(n,part={}){
   seen.add(+n)
   const p=document.createElement('div')
   p.className=/^(title|heading)/i.test(part.style||'')?'heading':'para'
   if(part.align)p.style.textAlign=part.align
   if(part.pageBreak)p.classList.add('explicitBreak')
   for(const k of groups[n]||[])p.append(textNode(k))
   if(!p.firstChild)p.append(document.createElement('br'))
   return p
  }
  if(s.kind==='docx'){
   for(const part of s.data.layout||[]){
    if(part.image){const img=part.overlay?imageNode(part.image):scanPicture(s,part);if(part.overlay)img.className='priorMark';else img.style.width=part.width+'px';img.style.maxWidth='100%';paper.append(img);continue}
    if(part.table){
     const table=document.createElement('table')
     for(const row of part.table){const tr=table.insertRow();for(const cell of row){let td=tr.insertCell();for(const j of cell)td.append(paragraph(j))}}
     paper.append(table)
    }else paper.append(paragraph(part.i,part))
   }
  }else if(s.kind==='xlsx'){
   const rows=new Map(),cols=new Map()
   function index(col){return [...col].reduce((v,l)=>v*26+l.charCodeAt(0)-64,0)}
   const extra=Object.values(changes()).filter(r=>r.emptyCell&&r.key===(s.index?s.index+'.':'')+r.address&&r.text)
   for(const r of [...s.data.items,...extra]){
    const [,c,n]=r.address.match(/^([A-Z]+)(\d+)$/)
    if(!rows.has(n))rows.set(n,{})
    rows.get(n)[c]=r;cols.set(c,index(c))
   }
   // Expose blank addresses between populated cells as real edit targets.
   const columnName=n=>(n>26?columnName(Math.floor((n-1)/26)):'')+String.fromCharCode(65+(n-1)%26)
   const maxCol=Math.max(1,...cols.values()),maxRow=[...rows.keys()].reduce((a,b)=>Math.max(a,+b),1)
   let headers=[...cols.keys()].sort((a,b)=>cols.get(a)-cols.get(b))
   if(maxRow*maxCol<=40000){
    headers=Array.from({length:maxCol},(_,i)=>columnName(i+1))
    for(let n=1;n<=maxRow;n++)if(!rows.has(String(n)))rows.set(String(n),{})
   }
   if(headers.length*rows.size>40000)throw Error('The worksheet preview is too large.')
   const table=document.createElement('table'),tr=table.insertRow()
   for(let c of [' ',...headers])tr.insertCell().textContent=c
   for(let [n,row] of [...rows].sort((a,b)=>a[0]-b[0])){
    const tr=table.insertRow();tr.insertCell().textContent=n
    for(const c of headers){
     const cell=tr.insertCell(),address=c+n,key=s.index?s.index+'.'+address:address
     if(!row[c]){
      s.data.byKey??=new Map(s.data.items.map(r=>[r.key,r]))
      if(!s.data.byKey.has(key))s.data.byKey.set(key,{key,address,text:'',numeric:false,emptyCell:true})
     }
     cell.append(textNode(key))
    }
   }
   paper.append(table)
   // Map anchors to the actual preview cells, including row and column headers.
   const origin=p=>{
    const cell=table.rows[p.row+1]?.cells[p.col+1]
    return p.row==null?p:{x:(cell?cell.offsetLeft:46+p.col*124)+p.x,y:(cell?cell.offsetTop:32+p.row*35)+p.y}
   }
   for(const pic of s.data.pictures||[]){
    const {x,y}=origin(pic.origin),end=pic.end&&origin(pic.end)
    const w=end?end.x-x:pic.w,h=end?end.y-y:pic.h
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=16000&&y+h<=16000))continue
    const im=imageNode(pic.img);im.className='sheetGraphic'
    Object.assign(im.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
    paper.append(im)
    paper.style.minWidth=Math.max(parseFloat(paper.style.minWidth)||0,x+w)+'px'
    paper.style.minHeight=Math.max(parseFloat(paper.style.minHeight)||0,y+h)+'px'
   }
   for(const img of s.data.overlays||[]){const im=imageNode(img);im.className='priorMark';paper.append(im)}
   return
  }else{
   const layout=s.data.layouts[s.index]
   paper.style.background=layout.bg||'#fff'
   $('mini'+s.index).textContent=s.data.items.filter(r=>+r.key.split('.')[0]===s.index).map(r=>editRecord(r.key).text).join(' ').slice(0,85)
   for(const pic of layout.pictures){
    const im=pic.overlay?imageNode(pic.image):scanPicture(s,pic);Object.assign(im.style,{position:'absolute',left:pic.x+'px',top:pic.y+'px',width:pic.w+'px',height:pic.h+'px'})
    if(pic.overlay)im.className='priorMark'
    paper.append(im)
   }
   for(const table of layout.tables){
    const grid=document.createElement('table')
    grid.className='slideTable'
    Object.assign(grid.style,{left:table.x+'px',top:table.y+'px',width:table.w+'px',height:table.h+'px'})
    for(const row of table.rows){
     const tr=grid.insertRow()
     if(row.height)tr.style.height=row.height+'px'
     for(const [i,cell] of row.cells.entries()){
      const td=tr.insertCell()
      if(table.widths[i])td.style.width=table.widths[i]+'px'
      if(cell.fill)td.style.backgroundColor=cell.fill
      for(const n of cell.ps)td.append(paragraph(n))
     }
    }
    paper.append(grid)
   }
   for(const sh of layout.shapes){
    if(sh.fill&&['ellipse','rect','triangle','diamond','roundRect'].includes(sh.geometry)&&sh.w>0&&sh.h>0){
     const art=document.createElement('canvas')
     art.className='slideGraphic';art.width=Math.min(2000,Math.ceil(sh.w*2));art.height=Math.min(2000,Math.ceil(sh.h*2))
     Object.assign(art.style,{position:'absolute',top:sh.y+'px',left:sh.x+'px',width:sh.w+'px',height:sh.h+'px'})
     const g=art.getContext('2d')
     g.scale(art.width/sh.w,art.height/sh.h);g.fillStyle=sh.fill
     if(sh.geometry==='ellipse')g.ellipse(sh.w/2,sh.h/2,sh.w/2,sh.h/2,0,0,Math.PI*2)
     else if(sh.geometry==='triangle'){g.moveTo(sh.w/2,0);g.lineTo(sh.w,sh.h);g.lineTo(0,sh.h)}
     else if(sh.geometry==='diamond'){g.moveTo(sh.w/2,0);g.lineTo(sh.w,sh.h/2);g.lineTo(sh.w/2,sh.h);g.lineTo(0,sh.h/2)}
     else if(sh.geometry==='roundRect'&&g.roundRect)g.roundRect(0,0,sh.w,sh.h,Math.min(sh.w,sh.h)/6)
     else g.rect(0,0,sh.w,sh.h)
     g.fill();paper.append(art)
    }
    const node=document.createElement('div');node.className='shape'
    Object.assign(node.style,{top:sh.y+'px',left:sh.x+'px',width:sh.w+'px',fontSize:sh.size+'px',color:sh.color||'#202334',fontWeight:sh.bold?'bold':'normal'})
    for(let n of sh.ps)node.append(paragraph(n))
    paper.append(node)
   }
  }
  const extras=Object.keys(groups).filter(n=>!seen.has(+n))
  if(extras.length){
   const other=document.createElement('div');other.className='otherRuns'
   for(const n of extras)other.append(paragraph(n))
   paper.append(other)
  }
  if(!Object.keys(groups).length&&!pictures(s).length)info('No picture or text on this page. Try another page.')
 }


 let renderTimer
 function preview(){
  clearTimeout(renderTimer);renderTimer=setTimeout(()=>{if(state)paint()},110)
 }
 async function paint(reset=false){
  clearTimeout(renderTimer)
  openingGroup=queuedGroup;queuedGroup=null
  const s=state,v=++viewToken,box=$('surface'),paper=$('paper'),model=s.data
  const pdf=s.kind==='pdf',ppt=s.kind==='pptx',sheet=s.kind==='xlsx'
  const W=pdf?model.w:ppt?model.layouts[s.index].w:612,H=pdf?model.h:ppt?model.layouts[s.index].h:792
  const angle=desktop?((model.displayRotation||0)+(angles()[s.index]||0))%360:0
  const scale=s.zoom*(sheet?1:Math.min(2.4,(box.clientWidth-(window.innerWidth<650?26:65))/(angle%180?H:W),ppt?(box.clientHeight-72)/(angle%180?W:H):Infinity))
  const az=Math.max(.12,scale)
  const redraw=()=>{
   graphics?.close();graphics=null;paper.onclick=null;paper.onpointerdown=null
   live=null;formatting.hide()
   $('scanDock')?.replaceChildren()
   paper.replaceChildren();paper.className='page-'+s.kind+(s.showText&&(editing()||mode==='region')?' showText':'');paper.removeAttribute('style')
   Object.assign(paper.style,{width:sheet?'max-content':W+'px',minHeight:sheet?'0':H+'px',zoom:az})
   paper.dataset.zoom=String(az);paper.dataset.angle=String(angle)
   box.classList.toggle('showPreviews',s.showText)
   if(reset&&(!desktop||!pdf)){box.scrollTop=0;box.scrollLeft=0}
   desktop?.layout(az,W,H,reset)
  }
  function enableGraphics(){
   if(isViewer()||selected||!['select','region','object'].includes(mode))return
   graphics=graphicPicker({paper,root,pictures:model.graphics,notify:info,gallery:s.gallery??=[],
    marks:Object.values(changes()).filter(m=>m.added&&m.page===s.index),
    applyObject({original,box,img,mark,color}){
     const W=paper.offsetWidth,H=paper.offsetHeight,next={...changes()}
     if(s.kind==='docx'&&H>840)return info('Convert this long Word preview to PDF before moving artwork.',true)
     const add=(kind,area,extra)=>{
      const key=s.index+'.add.'+(++revision)
      next[key]={x:area.x,y:area.y,w:area.w,h:area.h,...extra,key,kind,added:true,W,H,page:s.index}
     }
     if(mark)delete next[mark.key]
     else add('patch',original,{color})
     if(img)add('image',box,{img})
     picked=null;selected=null;mode='select';commit(next);inspector();paint()
     info(img?'Image updated.':'Object covered in this copy. Undo to restore.')
    },
    duplicate(img,box){
    const W=paper.offsetWidth,H=paper.offsetHeight
    if(s.kind==='docx'&&H>840)return info('Convert this multipage preview to PDF before placing a copy.',true)
    const key=s.index+'.add.'+(++revision)
    const mark=shift({...box,img,kind:'image',added:true,W,H,page:s.index,key},12,12,W,H)
    selected=null;picked=key;mode='select'
    commit({...changes(),[key]:mark});inspector();paint()
   }})
   if(mode==='select')paper.onclick=e=>{
    if(!graphics||e.target.closest('button,.piece,.graphicFrame,.markActions,td,input,textarea')||!e.detail)return
    const [x,y]=graphics.pos(e)
    graphics.open(graphics.detect(x,y))
   }
  }
  if(!pdf){
   redraw();officePaper(s,paper);desktop?.orient();enableGraphics()
   if(selected)mountFields(paper)
   if(editing()&&!Object.values(changes()).some(m=>m.added&&m.page===s.index))return
   const w=paper.offsetWidth,h=paper.offsetHeight
   if(!w||!h||w*h>16000000||Math.max(w,h)>16000){info('Document too large for annotations.',true);return}
   const c=document.createElement('canvas');c.className='overlay';c.width=w;c.height=h;paper.append(c)
   const marks=Object.values(changes()).filter(m=>m.added&&m.page===s.index&&!editKeys().includes(m.key))
   bind(c,w,h,marks,()=>c.getContext('2d').clearRect(0,0,w,h));drawMarks(c.getContext('2d'),marks);return
  }
  try{
   const inline=!isViewer()&&selected&&editing()
   const keys=new Set(editKeys())
   const values=inline?{...changes()}:draft?{...changes(),[selected]:draft}:changes()
   if(inline)for(const key of keys)values[key]={...editRecord(key),removed:true}
   const page=s.pages.peek(s.index,values)||await s.pages.get(s.index,values)
   if(s!==state||v!==viewToken)return
   s.cache=page
   redraw()
   const bg=s.cache.base
   const visibleMarks=activeMarks(model,values).filter(m=>!inline||!keys.has(m.key))
   // Mount the rendered page itself for viewing and selection. A second
   // full-size canvas is only needed when drawing or compositing edits.
   const direct=editing()&&!visibleMarks.length&&!inline
   const c=direct?bg:document.createElement('canvas')
   if(!direct){c.width=bg.width;c.height=bg.height}
   const g=c.getContext('2d')
   if(!direct){g.drawImage(bg,0,0);g.scale(c.width/W,c.height/H)}
   const marks=visibleMarks.map(m=>{
    if(m.kind!=='text')return m
    g.font=fontCSS(m)
    return {...m,w:m.w||g.measureText(m.text).width}
   })
   drawMarks(g,marks)
   paper.append(c)
   desktop?.orient()
   c.oncontextrestored=()=>{
    if(s!==state||!paper.contains(c))return
    if(direct)s.pages.reload(s.index,values).then(()=>{
     if(s===state&&paper.contains(c))paint()
    }).catch(()=>{if(s===state)info('Use the page menu to reload the preview.',true)})
    else paint()
   }
   const thumb=$('mini'+s.index)
   if(thumb&&!draft&&!inline){
    thumb.dataset.turn=String(angles()[s.index]||0)
    const tiny=turnedCanvas(c,angle,260);thumb.replaceChildren(tiny);thumb.dataset.fresh='yes';desktop?.thumbnail(s.index)
   }
   if(editing()||mode==='region'){
    const candidates=model.items.filter(r=>!values[r.key]?.removed||keys.has(r.key))
    for(const r of candidates){
     const a=editRecord(r.key)||r
     const hit=searchQuery.trim()&&(a.text||'').toLowerCase().includes(searchQuery.trim().toLowerCase())
     let b=document.createElement('button')
     b.dataset.item=a.key
     b.className='pdfHit'+(r.scan?' recognized':'')+(selected===a.key||hit?' selected':'')+(values[r.key]?' revised':'')
     b.title=b.ariaLabel=a.text||'Edit empty text'
     b.setAttribute('aria-label',b.title)
     g.font=fontCSS(a)
     styleText(b,a)
     const bounds=hitBounds(a,r)
     if(r.scan?.cellId!=null)b.dataset.cell=r.scan.cellId
     Object.assign(b.style,{left:bounds.x+'px',top:bounds.y+'px',width:bounds.w+'px',height:bounds.h+'px'})
     if(a.angle)b.style.transform="rotate("+a.angle+"deg)"
     if(mode==='region'){b.style.pointerEvents='none';b.classList.add('recognized');b.tabIndex=-1}
     b.onclick=()=>select(a.key)
     paper.append(b)
    }
   }
   enableGraphics()
   if(inline)mountFields(paper)
   if(!direct)bind(c,W,H,marks,()=>g.drawImage(bg,0,0,W,H))
  }catch(e){
   if(state!==s||v!==viewToken)return
   try{
    const fallback=await readPDF(s.file,d=>render(d,s.index+1,108))
    if(state!==s||v!==viewToken)return
    redraw();paper.append(fallback);desktop?.orient()
    info('Preview only. Could not load editing controls. '+e.message,true)
   }catch{if(state===s)info('Could not display this page. '+e.message,true)}
  }
 }
 function clearHandles(){
  picked=null
  $('paper').querySelector('.markActions')?.remove()
  $('paper').querySelector('.markTarget.chosen')?.classList.remove('chosen')
 }
 function removeMark(key){
  if(!changes()[key]?.added&&draft?.key!==key)return
  const next={...changes()}
  delete next[key];picked=null;selected=null
  commit(next);inspector();paint();info('Removed. Use Undo to restore.')
 }
 function paperInk(x,y){
  const paper=$('paper'),box=paper.getBoundingClientRect()
  const hex=rgb=>'#'+Array.from(rgb).slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join('')
  let bg='#ffffff',items=[],sample
  if(state.kind==='pdf'){
   const base=state.cache?.base
   if(base){
    const px=S(Math.floor(x*base.width/state.data.w),0,base.width-1)
    const py=S(Math.floor(y*base.height/state.data.h),0,base.height-1)
    const ctx=base.getContext('2d')
    bg=hex(ctx.getImageData(px,py,1,1).data)
    sample=t=>{
     if(changes()[t.key])return null
     const sx=base.width/state.data.w,sy=base.height/state.data.h
     const left=S(Math.floor(t.x*sx),0,base.width-1),top=S(Math.floor(t.y*sy),0,base.height-1)
     const w=S(Math.ceil(t.w*sx),1,Math.min(640,base.width-left))
     const h=S(Math.ceil(t.h*sy),1,Math.min(180,base.height-top))
     return renderedInk(ctx.getImageData(left,top,w,h).data)
    }
   }
   items=state.data.items.filter(t=>!changes()[t.key]?.removed).map(t=>({...t,...changes()[t.key]}))
  }else{
   const scale=+paper.dataset.zoom||1
   bg=hex(getComputedStyle(paper).backgroundColor.match(/\d+/g))
   for(const node of paper.querySelectorAll('.piece')){
    const r=node.getBoundingClientRect()
    items.push({...localRect(r,box,+paper.dataset.angle,scale),color:hex(getComputedStyle(node).color.match(/\d+/g))})
   }
  }
  return dateColor(items,x,y,bg,sample)
 }
 function bind(c,W,H,marks,reset){
  const g=c.getContext('2d'),s=state,paper=$('paper')
  const angle=+paper.dataset.angle||0,zoom=uprightSize(c.getBoundingClientRect(),angle)[0]/W
  const redraw=items=>{reset();drawMarks(g,items)}
  const pos=e=>{
   const box=c.getBoundingClientRect()
   const [x,y]=localPoint(e.clientX,e.clientY,box,angle),[w,h]=uprightSize(box,angle)
   return [S(x*W/w,0,W),S(y*H/h,0,H)]
  }
  const save=m=>{
   picked=m.key;selected=null
   commit({...changes(),[m.key]:m});inspector();paint()
  }
  function actions(m,target){
   clearHandles();picked=m.key;target.classList.add('chosen')
   if(mode==='date'&&m.kind==='date')$('ink').value=m.color
   const bar=document.createElement('div')
   bar.className='markActions'
   function action(name,icon,run){
    const b=document.createElement('button')
    b.type='button';b.title=name;b.setAttribute('aria-label',name);b.textContent=icon;b.onclick=run
    bar.append(b)
   }
   if(['sticky','watermark'].includes(m.kind)){
    action('Edit '+m.kind,'✎',()=>editorDialog(root,m.kind,(value,ink)=>save({...m,label:value,color:ink}),m.label,m.color))
   }
   if(m.kind==='text')action('Edit added text','✎',()=>select(m.key))
   action('Rotate 45 degrees','↻',()=>{
    if(!apply(false))return
    const value=changes()[m.key]||m
    save(shift({...value,angle:((value.angle||0)+45)%360},0,0,W,H))
   })
   action('Delete object','×',()=>removeMark(m.key))
   paper.append(bar)
   const b=bounds(m),a=(m.angle||0)*Math.PI/180
   const radius=(Math.abs(Math.cos(a))*b.h+Math.abs(Math.sin(a))*b.w)/2
   const cy=b.y+b.h/2,gap=8/zoom,h=bar.offsetHeight/zoom,w=bar.offsetWidth/zoom
   const top=cy-radius-gap-h
   Object.assign(bar.style,{transform:'scale('+(1/zoom)+')',top:S(top>=0?top:cy+radius+gap,0,H-h)+'px',left:S(b.x+(b.w-w)/2,0,W-w)+'px'})
  }
  function targetFor(m){
   const b=document.createElement('button')
   b.className='markTarget';b.type='button'
   b.setAttribute('aria-label','Move '+m.kind)
   b.title='Drag to move or select for more options'
   function place(value){
    const {x,y,w,h}=bounds(value),width=Math.max(w,10/zoom),height=Math.max(h,10/zoom)
    Object.assign(b.style,{left:x+(w-width)/2+'px',top:y+(h-height)/2+'px',width:width+'px',height:height+'px',transform:'rotate('+(value.angle||0)+'deg)'})
   }
   place(m);paper.append(b)
   if(m.kind==='text'){
    b.dataset.mark=m.key
    b.onclick=()=>select(m.key)
    return
   }
   if(picked===m.key)actions(m,b)
   function activate(){
    if(!apply(false))return false
    if(m.kind==='text')m=changes()[m.key]||m
    selected=null;inspector();actions(m,b)
    return true
   }
   b.onclick=e=>{if(!e.detail&&picked!==m.key)activate()}
   b.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!activate())return
    e.preventDefault();b.setPointerCapture(e.pointerId)
    const [x,y]=pos(e)
    let moved
    b.onpointermove=ev=>{
     const [X,Y]=pos(ev)
     if(!moved&&Math.hypot(X-x,Y-y)*zoom<3)return
     paper.querySelector('.markActions')?.remove()
     moved=shift(m,X-x,Y-y,W,H)
     place(moved);redraw(marks.map(r=>r.key===m.key?moved:r))
    }
    b.onpointerup=ev=>{
     b.onpointermove(ev);b.onpointermove=b.onpointerup=b.onpointercancel=null
     if(moved)save(moved)
     else if(m.kind==='image'&&graphics){clearHandles();graphics.open({...bounds(m),mark:m})}
     else if(m.kind==='text')select(m.key)
    }
    b.onpointercancel=()=>paint()
   }
  }
  paper.onpointerdown=e=>{if(!e.target.closest('.markTarget,.markActions'))clearHandles()}
  if(mode!=='erase'&&mode!=='region'&&mode!=='object')for(const m of marks){
   // Explicit text editing must reach text below highlights and other overlays.
   if(m.added&&m.kind!=='patch'&&(mode!=='edit'||m.kind==='text')&&mode!=='pen')targetFor(m)
  }
  function officeHits(x,y,X,Y){
   const r=c.getBoundingClientRect()
   const l=Math.min(x,X),t=Math.min(y,Y),bottom=Math.max(y,Y),right=Math.max(x,X)
   const hits=[],point=right-l+bottom-t<5
   function coords(box){return localRect(box,r,angle,zoom)}
   const intersects=a=>a.x<=right&&a.y<=bottom&&a.x+a.w>=l&&a.y+a.h>=t
   for(const node of paper.querySelectorAll('.piece[data-item]')){
    const hit=Array.from(node.getClientRects(),coords).find(intersects)
    if(!hit)continue
    const result={...hit,key:node.dataset.item}
    hits.push(result)
   }
   return point?hits.slice(-1):hits
  }
  function eraseRows(hits){
   const next={...changes()}
   let count=0,scanned=false
   for(const {key} of hits){
    const original=currentItem(key)
    if(!original||original.readonly)continue
    if(original.scan||s.kind==='pdf'&&!original.ops.length)scanned=true
    next[key]={...(original.scan?original:{}),text:'',removed:true,...(s.kind==='xlsx'?{numeric:false}:{})}
    count++
   }
   if(!count){info('Formula cells are read-only.',true);return}
   selected=picked=null;commit(next);paint()
   info(scanned?'Image text erased. Check the reconstructed background or use Undo.':'Text erased. Use Undo to restore.')
  }
  async function blankText(box){
   if(s!==state||!paper.isConnected||!apply(false))return
   const stop=localSpinner(paper.querySelector('.pendingArea'))
   const key=s.index+'.add.'+(++revision),size=Math.min(16,box.h/1.2)
   selected=key;picked=null;mode='edit';details=false
   draft={key,added:true,kind:'text',page:s.index,text:'',x:box.x,baseline:box.y+.94*size,
    font:'Arial',color:'#1b2539',size,W,H,entryWidth:box.w,entryHeight:box.h}
   toolbar();inspector()
   try{
    await paint()
    if(s===state&&selected===key)$('inlineValue')?.focus({preventScroll:true})
   }finally{stop()}
  }
  async function manualRegion(x,y,X,Y,erase){
   if(erase&&(Math.abs(x-X)<4||Math.abs(y-Y)<3)){info('Drag a tight rectangle around the text.');return}
   let l=Math.min(x,X)/W,t=Math.min(y,Y)/H,w=Math.abs(x-X)/W,h=Math.abs(y-Y)/H
   const area={x:l*W,y:t*H,w:w*W,h:h*H}
   if(!erase&&s.kind==='pdf'&&!s.data.hasScanImage)return blankText(area)
   let slot=-1
   const current=viewToken
   if(s.kind!=='pdf'){
    const rect=c.getBoundingClientRect(),cx=(l+w/2)*W,cy=(t+h/2)*H
    const bounds=el=>localRect(el.getBoundingClientRect(),rect,angle,zoom)
    const frame=[...paper.querySelectorAll('[data-slot]')].reverse().find(el=>{
     const a=bounds(el)
     return cx>=a.x&&cx<=a.x+a.w&&cy>=a.y&&cy<=a.y+a.h
    })
    if(!frame){
     if(!erase)return blankText(area)
     info('Drag inside a document picture or select existing text.');return
    }
    const a=bounds(frame)
    slot=+frame.dataset.slot
    l=(l*W-a.x)/a.w;t=(t*H-a.y)/a.h
    w*=W/a.w;h*=H/a.h
    try{await scanSource(s,pictures(s).find(p=>p.slot===slot))}catch{info('This picture could not be opened.',true);return}
    if(current!==viewToken||s!==state)return
   }
   const left=Math.max(0,l),top=Math.max(0,t)
   const box={x:left,y:top,w:Math.min(1,l+w)-left,h:Math.min(1,t+h)-top}
   if(erase)return eraseRows([addRegion(s,slot,box)])
   const source=slot===-1?s.cache.base:s.sources.get(pictures(s).find(p=>p.slot===slot)?.image)
   let text='',ink
   if(source){
    const area=rectPixels(box,source.width,source.height),crop=document.createElement('canvas')
    crop.width=area.w+12;crop.height=area.h+12
    const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height)
    ctx.drawImage(source,area.x,area.y,area.w,area.h,6,6,area.w,area.h)
    info('Reading the selected area…')
    s.regions++;updateScanUI(s)
    try{
     const scanner=pageScanner(s.ocr.signal,'auto')
     let words
     try{words=await scanner.read(crop,0,true)}finally{scanner.close()}
     text=words.map(r=>r.text).join(' ');ink=words[0]?.color
    }catch{/* Manual typing remains available if OCR fails. */}
    finally{s.regions--;updateScanUI(s)}
    if(s!==state||current!==viewToken)return
   }
   if(!text.trim())return blankText(area)
   return select(addRegion(s,slot,box,text,ink).key)
  }
  function pdfItems(){
   return s.data.items.filter(t=>!changes()[t.key]?.removed).map(t=>{
    const r={...t,...changes()[t.key]}
    if(changes()[t.key]&&!r.scan){g.font=fontCSS(r);r.w=g.measureText(r.text).width*(r.stretch||1)}
    return r
   })
  }
  async function coverText(hits){
   const at=changes(),v=viewToken,bg=s.cache.base
   const sx=bg.width/W,sy=bg.height/H
   const erase={...at}
   let diff
   for(const t of hits)if(t.ops.length&&!at[t.key])erase[t.key]={removed:true}
   if(hits.some(t=>erase[t.key]?.removed)){
    try{diff=await readPDF(s.file,d=>pdfSurface(d,s.data,erase,Math.min(2.25,Math.sqrt(14000000/(W*H)))))}catch{}
   }
   if(v!==viewToken||s!==state||changes()!==at)return
   const next={...at}
   for(const t of hits){
    let b=bounds(t)
    if(diff&&!at[t.key]&&t.ops.length){
     const x=Math.max(0,Math.floor(b.x*sx)-2),y=Math.max(0,Math.floor(b.y*sy)-2)
     const w=Math.min(bg.width-x,Math.ceil(b.w*sx)+4),h=Math.min(bg.height-y,Math.ceil(b.h*sy)+4)
     if(w>0&&h>0){
      const pixels=canvas=>canvas.getContext('2d').getImageData(x,y,w,h).data
      const box=inkBox(pixels(bg),pixels(diff),w,h)
      if(box)b={x:(box.x+x)/sx,y:(box.y+y)/sy,w:box.w/sx,h:box.h/sy}
     }
    }
    const key=s.index+'.add.'+(++revision),pad=Math.max(1,Math.min(3,t.size*.1))
    const x=Math.max(0,b.x-pad),y=Math.max(0,b.y-pad)
    next[key]={key,added:true,page:s.index,kind:'blank',x,y,w:Math.min(W-x,b.w+2*pad),h:Math.min(H-y,b.h+2*pad),color:'#000000',W,H}
    picked=key
   }
   commit(next);paint();info('Text covered in black. The underlying text can still be searchable.')
  }
  if(mode==='object'||mode==='region'){
   // Read the visible hit rectangles, including rotated pages, wrapped Word
   // runs and Excel cells. Keep the fields independent within one selection.
   const targets=()=>{
    const rect=c.getBoundingClientRect(),hits=[]
    for(const m of marks)if(m.added&&m.kind==='text')hits.push({...bounds(m),key:m.key})
    for(const node of paper.querySelectorAll('[data-item]')){
     const key=node.dataset.item
     for(const area of node.getClientRects()){
      hits.push({...localRect(area,rect,angle,zoom),key})
     }
    }
    return hits
   }
   areaSelect({paper,canvas:c,W,H,zoom,pos,
    at:(x,y)=>targets().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h),
    complete(box,x,y,tap,target){
     if(!graphics||s!==state)return false
     const manual=mode==='object'
     if(!manual&&(!tap||target))return false
     const area=tap?graphics.detect(x,y,manual):box
     if(!area&&!manual)return false
     if(area)return graphics.open(area)
     return graphics.open({x:x-36/zoom,y:y-24/zoom,w:72/zoom,h:48/zoom})
    },
    async open(box,x,y,frame,blank){
     if(s!==state||mode!=='region'||!frame.isConnected)return
     const hits=blank?[]:targets()
     const keys=areaKeys(hits,box).filter(k=>!editRecord(k)?.readonly)
     const eligible=new Set(keys)
     const hit=pickArea(hits.filter(t=>eligible.has(t.key)),box,x,y)
     if(hit)return select(hit.key,null,keys.length>1?{keys,box}:null)
     const locked=pickArea(hits,box,x,y)
     if(locked)return select(locked.key)
     const stop=localSpinner(frame)
     try{await manualRegion(box.x,box.y,box.x+box.w,box.y+box.h,false)}
     finally{stop()}
    }
   })
   return
  }
  if(mode==='blank'&&s.kind==='pdf'){
   const items=pdfItems()
   c.onpointermove=e=>{
    const [x,y]=pos(e),match=textHits(items,x,y,x,y)[0]
    redraw(marks)
    if(!match)return
    const b=bounds(match)
    g.save();g.strokeStyle='#6550df';g.lineWidth=1.5/zoom
    g.strokeRect(b.x-1,b.y-1,b.w+2,b.h+2);g.restore()
   }
   c.onpointerleave=e=>{if(!c.hasPointerCapture(e.pointerId))redraw(marks)}
  }
  c.onpointerdown=e=>{
   if(s!==state||editing()||e.button!==0||!e.isPrimary)return
   const [x,y]=pos(e),id=s.index+'.add.'+(++revision)
   if(mode==='add'){
    // Do not let the same press dismiss the empty field in surface.pointerdown.
    e.stopPropagation()
    if(!apply(false))return
    selected=id;picked=null;mode='edit';details=false
    draft={key:id,added:true,kind:'text',page:s.index,text:'',x,baseline:Math.max(1,y),font:'Arial',color:'#1b2539',size:16,W,H}
    toolbar();inspector();paint().then(()=>$('inlineValue')?.focus());return
   }
   c.setPointerCapture(e.pointerId)
   if(mode==='blank'&&s.kind==='pdf'){
    const items=pdfItems(),target=textHits(items,x,y,x,y)
    if(target.length){
     c.onpointermove=ev=>{
      redraw(marks)
      const [X,Y]=pos(ev)
      for(const t of textHits(items,x,y,X,Y)){
       const b=bounds(t);g.fillStyle='#000';g.fillRect(b.x,b.y,b.w,b.h)
      }
     }
     c.onpointerup=ev=>{
      const hits=textHits(items,x,y,...pos(ev))
      c.onpointermove=c.onpointerup=null
      redraw(marks);coverText(hits.length?hits:target)
     }
     c.onpointercancel=()=>paint()
     return
    }
   }
   c.onpointercancel=()=>{c.onpointermove=c.onpointerup=null;paint()}
   if(mode==='erase'){
    const hit=[...marks].reverse().find(m=>m.added&&m.kind!=='patch'&&contains(m,x,y,3/zoom))
    if(hit)return removeMark(hit.key)
    const items=s.kind==='pdf'?pdfItems():null
    const find=(X,Y)=>items?textHits(items,x,y,X,Y):officeHits(x,y,X,Y)
    c.onpointermove=ev=>{
     const [X,Y]=pos(ev);redraw(marks)
     g.save();g.fillStyle='#eb445533';g.fillRect(x,y,X-x,Y-y)
     for(const r of find(X,Y)){
      const b=bounds(r);g.fillRect(b.x,b.y,b.w,b.h)
     }
     g.restore()
    }
    c.onpointerup=ev=>{
     const [X,Y]=pos(ev),hits=find(X,Y)
     c.onpointermove=c.onpointerup=null;redraw(marks)
     if(hits.length)return eraseRows(hits)
     if(s.kind==='xlsx')return info('Select a non-formula cell to erase.')
     manualRegion(x,y,X,Y,true)
    }
    return
   }
   if(s.kind==='docx'&&H>840){info('This Word preview spans multiple pages. Convert to PDF for precise annotation placement.',true);return}
   const img=['image','sign'].includes(mode)?stamp:null
   const ink=mode==='blank'?'#000000':mode==='date'?(dateInk||paperInk(x,y)):color
   if(mode==='date')$('ink').value=ink
   const m={added:true,page:s.index,key:id,kind:mode,x,y,w:0,h:0,color:ink,points:[[x,y]],thick:2.4,img,label:mode==='date'?new Date().toLocaleDateString('en-IN'):label,W,H}
   c.onpointermove=ev=>{
    const [X,Y]=pos(ev)
    if(m.kind==='pen')m.points.push([X,Y])
    else Object.assign(m,{x:Math.min(x,X),y:Math.min(y,Y),w:Math.abs(X-x),h:Math.abs(Y-y),end:[X,Y]})
    redraw([...marks,m])
   }
   c.onpointerup=ev=>{
    c.onpointermove(ev);c.onpointermove=c.onpointerup=null
    if(s!==state)return
    if(m.kind==='blank'&&s.kind==='pdf'&&m.w+m.h>=5){
     const hits=textHits(pdfItems(),x,y,...pos(ev))
     if(hits.length){redraw(marks);coverText(hits);return}
    }
    if(m.kind==='pen'){
     let l=x,t=y,r=x,b=y
     for(const [px,py] of m.points){l=Math.min(l,px);t=Math.min(t,py);r=Math.max(r,px);b=Math.max(b,py)}
     Object.assign(m,{x:l,y:t,w:r-l,h:b-t})
    }else if(m.w+m.h<5||(!['line','arrow'].includes(m.kind)&&Math.min(m.w,m.h)<1)){
     m.w=Math.min(W,img||['date','watermark','sticky'].includes(mode)?160:['check','cross'].includes(mode)?26:70)
     m.h=Math.min(H,img?m.w*img.height/img.width:mode==='date'?28:mode==='sticky'?90:m.w*.75)
     m.x=Math.min(x,W-m.w);m.y=Math.min(y,H-m.h)
     if(['line','arrow'].includes(mode)){m.points=[[m.x,m.y]];m.end=[m.x+m.w,m.y];m.h=0}
    }
    save(m);info('Drag to move. Select a mark to rotate or delete it.')
   }
  }
 }
 async function printDocument(){
  if(!state||state.busy||!apply())return
  const s=state,edits=changes(),source=documentTool()
  const finish=desktop?progress.start():null
  const printButton=$('printDocument')
  s.busy=true
  printButton.disabled=true
  printButton.setAttribute('aria-busy','true')
  $('export').disabled=true
  info('Preparing document for printing…')
  try{
   s.releasePrint?.()
   const {preparePrint}=await import('./print.js?v=a57d99ed34c3')
   const printable=Object.values(angles()).some(Boolean)?{...s,file:await desktop.asPdf(await currentFile()),kind:'pdf'}:s
   const job=await preparePrint(printable,source,printable===s?edits:{},tools,message=>{if(s===state)info(message)})
   if(s!==state){job.release();return}
   s.releasePrint=job.release
   job.print()
   info('Print dialog requested.')
  }catch(e){
   if(s===state)info(e.message||'Could not prepare this document for printing.',true)
  }finally{
   finish?.()
   if(s===state){
    s.busy=false
    $('printDocument').disabled=false
    $('printDocument').removeAttribute('aria-busy')
    $('export').disabled=false
   }
  }
 }
 async function download(){
  if(state.busy||!apply())return
  const s=state,at=changes(),viewer=isViewer()
  const finish=desktop?progress.start():null
  s.busy=true;$('export').disabled=true;info('Preparing your download…')
  try{
   // Reuse the local result until the edit history changes. No file transfer.
   if(!exportUrl||exportSnapshot!==at){
    const f=await currentFile()
    if(s!==state)return
    if(exportUrl)URL.revokeObjectURL(exportUrl)
    exportUrl=URL.createObjectURL(f);exportSnapshot=at
    s.exportSize=f.size
   }
   const a=document.createElement('a')
   a.href=exportUrl
   a.download=viewer&&!Object.keys(at).length?s.file.name:s.file.name.replace(/\.[^.]+$/,'')+'-edited.'+s.kind
   root.append(a);a.click();a.remove();record(tool.id,'download');saved=at;toolbar();info('Local copy ready · '+fmt(s.exportSize))
  }catch(e){if(s===state)info(e.message,true)}
  finally{finish?.();if(s===state){s.busy=false;$('export').disabled=false}}
 }
 window.addEventListener('keydown',e=>{
  if(!state||state.busy||document.querySelector('dialog[open]')||e.defaultPrevented)return
  const ctrl=e.metaKey||e.ctrlKey
  if(ctrl&&e.key.toLowerCase()==='f'){e.preventDefault();if($('toggleSearch')){$('toggleSearch').click();if(!$('findBar').hidden)$('viewFind').focus()}}
  if(ctrl&&e.key==='Enter'){e.preventDefault();apply()}
  if(ctrl&&e.key.toLowerCase()==='p'){e.preventDefault();if(!e.repeat)printDocument()}
  if(ctrl&&e.key.toLowerCase()==='s'){e.preventDefault();download()}
  if((e.key==='Delete'||e.key==='Backspace')&&picked&&!e.target.isContentEditable&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){
   e.preventDefault();removeMark(picked);return
  }
  if(ctrl&&e.key.toLowerCase()==='z'&&(!draft||e.target.tagName!=='TEXTAREA'&&!e.target.isContentEditable)){e.preventDefault();travel(e.shiftKey?1:-1)}
  if(ctrl&&e.key.toLowerCase()==='y'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();travel(1)}
  if(e.key==='Escape'){selected=null;draft=null;setMode('select')}
 },{signal:controller.signal})
 let resizeTimer
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(state&&!live&&!document.activeElement?.isContentEditable&&document.activeElement?.id!=='inlineValue'&&!document.querySelector('dialog[open]'))paint()},140)},{signal:controller.signal})
 window.addEventListener('beforeunload',e=>{if(state&&(draft||changes()!==saved)){e.preventDefault();e.returnValue=''}},{signal:controller.signal})
 handlers.close=close
 handlers.load=load
 if(file||sample)load(file)
}


import {captureTool} from './capture.js?v=6c19e026c8a1'
import {chooseAction} from './file-choice.js?v=ed34256f534c'
import {mountRepair} from './repair.js?v=f67910068220'
import {overview,mountWalkthrough} from './overview.js?v=9cf17eecf944'
import {controls,setupLimit,readLimit} from './targets.js?v=4699859b41ef'
import {categoryPath} from './categories.js?v=2eb3df3debde'
import {homepage,searchMeta,benefits} from './search-meta.js?v=58751dfd4a3a'
function pageMeta(tool){
 const {title,description}=tool?searchMeta(tool):homepage
 document.title=title
 document.querySelector('meta[name=description]').content=description
 const url='https://pdfwithlove.in/'+(tool?'tools/'+tool.id+'/':'')
 document.querySelector('link[rel=canonical]').href=url
 for(const [key,value] of Object.entries({url,title,description}))document.querySelector('meta[property="og:'+key+'"]').content=value
}
import {contactPanel,mountContact,mountRating} from './feedback.js?v=05b496a451d2'
import {paintNearby,forgetBadges,navigation,guide} from './guide.js?v=75332e67dbbb'
import {translateUI} from './language.js?v=d861a6e2d62c'
// Only jobs and editors use the large PDF/Office bundle. Share in-flight
// loads and retry after transient network errors.
let runtime
function ensureDocuments(){
 if(!runtime)runtime=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=new URL('./assets/documents.js?v=e9338039524c',import.meta.url)
  script.onload=()=>window.PDFLib&&window.JSZip&&window.OXML?resolve():script.onerror()
  script.onerror=()=>{
   script.remove()
   runtime=null
   reject(Error('Document tools could not load. Check your connection and try again.'))
  }
  document.head.append(script)
 })
 return runtime
}
import {mountScanner} from './scanner.js?v=0e585188dcb8'
import {autoDownload,features,viewers,visibleTools,createActivityLog,displayHistory} from './library.js?v=bb64883f3dea'
import {ic,toolIcon} from './icons.js?v=d849c3d88771'
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons=['pages','edit','swap','optimize','shield','word','slides','sheet','image','study','play','code','qr','edit','globe','swap','grid','pages','folder','sheet','design','music','ai'];
let log,store
try{store=window.localStorage}catch{}
function paintTheme(){
 const dark=document.documentElement.dataset.theme==='dark'
 for(const el of document.querySelectorAll('.theme')){
  el.title=dark?'Switch to light mode':'Switch to dark mode'
  el.setAttribute('aria-label',el.title)
  el.innerHTML=ic(dark?'sun':'moon',20)
  el.onclick=()=>{
   document.documentElement.dataset.theme=dark?'light':'dark'
   try{store?.setItem('paperdeskTheme',document.documentElement.dataset.theme)}catch{}
   paintTheme()
  }
 }
}
function record(id,action){
 log.record(id,action)
 const count=$('nav').querySelector('[data-nav="History"] .num')
 if(count)count.textContent=log.events.length
}
function confirmClearHistory(){
 const entries=log.events
 if(!entries.length)return
 const dialog=document.createElement('dialog')
 dialog.id='clearHistoryDialog'
 dialog.setAttribute('aria-labelledby','clearHistoryTitle')
 dialog.setAttribute('aria-describedby','clearHistoryInfo')
 dialog.innerHTML=`<form method="dialog">
  <div class="historyMark">${ic('delete',26)}</div>
  <button class="historyClose" value="cancel" aria-label="Close">${ic('close',19)}</button>
  <h2 id="clearHistoryTitle">Clear all history?</h2>
  <p id="clearHistoryInfo">Remove ${entries.length===1?'1 activity entry':entries.length+' activity entries'} from this browser? Your files and favorites will stay unchanged.</p>
  <div class="historyActions"><button autofocus value="cancel">Cancel</button><button value="clear">Clear history</button></div>
 </form>`
 document.body.append(dialog)
 dialog.onclick=e=>{if(e.target===dialog)dialog.close('cancel')}
 dialog.onclose=()=>{
  dialog.remove()
  // A storage event from another tab can replace the list behind the dialog.
  if(dialog.returnValue!=='clear'||log.events!==entries)return
  const undo=log.clear()
  draw()
  $('pauseLog')?.focus({preventScroll:true})
  const toast=document.createElement('div')
  toast.id='historyToast'
  toast.innerHTML=`${ic('check',20)}<span role="status">History cleared</span><button type="button">Undo</button>`
  document.body.append(toast)
  const expiry=setTimeout(()=>toast.remove(),5000)
  toast.querySelector('button').onclick=()=>{
   clearTimeout(expiry)
   toast.remove()
   undo()
   if(!current&&group==='History'&&!$('search').value.trim()){
    draw()
    $('clearLog')?.focus({preventScroll:true})
   }else nav()
  }
 }
 dialog.showModal()
}
function activityScreen(){
 $('main').innerHTML=displayHistory(log,byId,chip,ic,esc)
 $('clearLog').onclick=confirmClearHistory
 $('pauseLog').onclick=()=>{log.pause(!log.paused);draw()}
}
let catalog,groups,categoryCounts,token,caps,byId,group='Home',sort='Popular',current,files=[],edits={},resultUrl,editing,version=0,working=false;
const storage={get(){try{return JSON.parse(localStorage.paperdeskStars||'[]')}catch{return []}},save(x){try{localStorage.paperdeskStars=JSON.stringify(x)}catch{}}};
const savedStars=storage.get()
let stars=new Set(Array.isArray(savedStars)?savedStars:[]);
const closeMenu=()=>document.body.classList.remove('menu-open');
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(2)+' MB':(n/1073741824).toFixed(2)+' GB';
function chip(t){return toolIcon(t,groups.indexOf(t.group),ic)}

const formatInfo=[['PDF','PDF editor','#ef6159','M8 17c4-7 6-16 4-14s-1 11 6 12-5-5-12 1 2 3 2 1Z'],['DOCX','Word editor','#4385ed','M4 6l4 13 4-11 4 11 4-13'],['PPTX','PowerPoint editor','#f38a42','M10 4a8 8 0 1 0 10 10H10ZM14 3v7h7q-1-6-7-7Z'],['XLSX','Excel editor','#22a576','M6 5l12 14M18 5 6 19']]
function formatIcon(i){
 let [ext,title,c,path]=formatInfo[i]
 return `<svg aria-hidden="true" class="fileart" width="54" height="56" viewBox="0 0 54 56"><path d="M13 4h21l11 11v31q0 6-6 6H13q-6 0-6-6V10q0-6 6-6" fill="${c}" opacity=".19"/><path d="M34 4v8q0 4 4 4h7Z" fill="${c}" opacity=".55"/><rect x="2" y="15" width="33" height="32" rx="7" fill="${c}"/><path transform="translate(6 19)" d="${path}" stroke="white" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 24h4m-4 6h4m-4 6h4" stroke="${c}" opacity=".6" stroke-width="2"/></svg>`
}
function nav(){
 const links=['Home','All tools','Favorites','History',...groups]
 const marks=['house','grid','star','history',...icons]
 const counts=['',catalog.length,stars.size,log.events.length,...categoryCounts]
 $('nav').innerHTML=links.map((g,i)=>{
  const selected=g===group&&!$('search').value.trim()
  const count=counts[i]
  const path=i===0?'/':i===1?'/tools/':i>=4?categoryPath(g):null
  const tag=path?'a':'button'
  return (i===4?'<div class="kicker">Categories</div>':'')+`<${tag}${path?' href="'+path+'"':''} class="navitem ${selected?'selected':''}" ${selected?'aria-current="page"':''} data-nav="${esc(g)}">${ic(marks[i])}${esc(g)}<span class="num">${count}</span></${tag}>`
 }).join('')
 translateUI($('nav'))
}
function star(t){return `<button class="iconbtn star ${stars.has(t.id)?'active':''}" data-star="${t.id}" aria-pressed="${stars.has(t.id)}" aria-label="Favorite ${esc(t.title)}">${ic('star',17)}</button>`}
function draw(){
 forgetBadges($('main'))
 pageMeta()
 nav();
 const query=$('search').value.trim().toLowerCase();
 const home=group==='Home'&&!query;
 $('crumb').innerHTML='Workspace <span>/</span> <b>'+esc(query?'Search':group)+'</b>';

 if(!query&&group==='History')return activityScreen()
 const feat=features.map((id,i)=>`<a href="/tools/${id}/" data-open="${id}" class="editorlink">${formatIcon(i)}<span><strong>${formatInfo[i][1]}</strong><small>${['Edit and annotate','Write and format','Design slides','Edit cells'][i]}</small></span></a>`).join('')
 const hero=`<section class="hero" id="hero"><div><h1>${homepage.heading}</h1><p>${homepage.intro}</p><small class="benefits">${benefits}</small><div class="heroactions"><button class="primary" id="openAny">${ic('folder',19)} Open file</button><button class="secondary" id="demo">${ic('play',18)} Try a sample</button></div></div><img src="${new URL('./workshop.svg',import.meta.url).href}" alt=""></section>
 <div class="sec quick"><h2>Editors</h2></div><section class="editorlinks">${feat}</section>`
 const items=visibleTools(catalog,group,query,sort,stars)
 const lazy=items.length>36
 const cards=items.map((t,i)=>`<article class="card"><a href="/tools/${t.id}/" class="launch" data-open="${t.id}">${lazy&&i>=12?'<span class="chip docicon" aria-hidden="true" data-lazy-badge></span>':chip(t)}<strong>${esc(t.title)}</strong><small>${esc(t.details)}</small></a>${star(t)}</article>`)
 // Twelve cards form complete rows at all three responsive breakpoints.
 const rows=[]
 if(lazy){
  for(let i=0;i<cards.length;i+=12)rows.push('<div class="cardBatch">'+cards.slice(i,i+12).join('')+'</div>')
 }else rows.push(...cards)
 const title=query?'Search results':group;

 $('main').innerHTML=`${home?hero:`<section class="intro"><h1>${title==='All tools'?'<span class="librarymark">'+ic('grid',26)+'</span>':''}${esc(title)}</h1><p>${query?items.length+' matches for “'+esc($('search').value)+'”':group==='Favorites'?'Your starred tools are saved in this browser.':items.length+' tools · Choose a tool to begin.'}</p></section>`}
 <div class="sec"><h2>${home?'Popular tools':title==='All tools'?'Tool library':'Tools'}</h2>${home?`<a href="/tools/" class="seeall" data-nav="All tools">View all ${catalog.length} tools</a>`:`<div class="segment">${['Popular','A–Z'].map(x=>`<button class="${x===sort?'on':''}" data-sort="${x}" aria-pressed="${x===sort}">${x}</button>`).join('')}</div>`}</div>
 <section class="grid">${rows.join('')||'<div class="empty">No matching tools found. <button class="soft" data-nav="All tools">Show all tools</button></div>'}</section>
 ${home?overview(catalog.length,ic)+contactPanel():''}
`
 if(lazy)paintNearby($('main').querySelectorAll('[data-lazy-badge]'),el=>{
  el.outerHTML=chip(byId[el.parentElement.dataset.open])
 })
 translateUI($('main'));translateUI($('crumb'))
 if(home){
  mountWalkthrough($('why-choose'))
  mountContact($('contact').querySelector('form'),catalog,new URLSearchParams(location.search).get('from'))
  $('openAny').onclick=()=>pickEditor()
  $('demo').onclick=()=>startWorkshop('pdfedit',null,true)
  const hero=$('hero')
  hero.ondragover=e=>{e.preventDefault();hero.classList.add('over')}
  hero.ondragleave=()=>hero.classList.remove('over')
  hero.ondrop=e=>{e.preventDefault();hero.classList.remove('over');openAny(e.dataTransfer.files[0])}
 }
}
function pickEditor(){
 const input=document.createElement('input')
 input.type='file'
 input.onchange=()=>openAny(input.files[0]);input.click()
}
function openAny(file){
 if(!file)return
 const id=features.find(id=>byId[id].accept.includes(file.name.split('.').pop().toLowerCase()))
 if(id)startWorkshop(id,file)
 else chooseAction(file,catalog,key=>{
  openTool(key)
  inputFiles([file],true)
 })
}
// Keep the file chooser interactive even on a cold connection. The large
// document engine is only required once a file or sample has been selected.
function showEntry(root,tool,handlers){
  root.innerHTML=`<div class="bar barStart"><span class="wbrand"><img src="${new URL('./mark.svg',import.meta.url).href}" width="30" height="30" alt="">PDFWITHLOVE</span></div><section class="startdesk"><div class="entry-back"><button type="button" id="leave" title="Back to previous screen" aria-label="Back to previous screen">${ic("back",18)}<span>Back</span></button></div><h1>${esc(tool.title)}</h1>
  <div class="openpanel" id="wDrop">${ic('folder',39)}<h2>Open a ${tool.accept[0].toUpperCase()} file or image</h2><p>${esc(tool.details)}</p>
  <div class="heroactions"><button id="browse" class="primary">Choose a file</button><button id="example" class="secondary">Try a sample</button></div>
  <small>or drop here · Images open as PDF</small><small class="deviceLine">Processed on your device · Free · No login</small>
  <input type="file" accept=".${tool.editor},.png,.jpg,.jpeg,.webp,.bmp,.avif" id="loadfile" hidden></div><div role="status" id="wStatus"></div>${guide(tool,catalog,esc)}</section>`
  mountRating(root)
  $('leave').onclick=()=>handlers.close();translateUI(root)
  root.querySelectorAll('[data-open]').forEach(b=>b.onclick=e=>{e.stopPropagation();handlers.close();openTool(b.dataset.open)})
  $('browse').onclick=()=>$('loadfile').click()
  $('loadfile').onchange=e=>{if(e.target.files.length)handlers.load(e.target.files[0])}
  $('example').onclick=()=>handlers.load()
  $('wDrop').ondragover=e=>{e.preventDefault();$('wDrop').classList.add('over')}
  $('wDrop').ondragleave=()=>$('wDrop').classList.remove('over')
  $('wDrop').ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])handlers.load(e.dataTransfer.files[0])}
}
function startWorkshop(id,file,sample=false,focusText=null){
 if(document.body.classList.contains('working'))return
 closeMenu()
 const originY=window.scrollY,focus=document.activeElement
 const restore=()=>{
  pageMeta(current)
  if(group==='History'&&!current&&!$('search').value.trim())draw()
  if(focus?.isConnected)focus.focus({preventScroll:true})
  window.scrollTo(0,originY)
 }
 const root=document.createElement('div'),tool=byId[id]
 root.className='workbench'
 document.body.append(root);document.body.classList.add('working')
 pageMeta(tool);record(id,'open')
 let loading=false
 const handlers={close(){root.remove();document.body.classList.remove('working');restore()},load:begin}
 showEntry(root,tool,handlers)
 if(file||sample)begin(file)
 async function begin(selected){
  if(loading||!root.isConnected)return
  loading=true
  const status=$('wStatus')
  $('loadfile').value=''
  status.textContent='Opening document…';status.classList.remove('problem')
  for(const id of ['browse','example'])$(id).disabled=true
  try{
   if(!document.querySelector('link[href*="penfaces.css"]')){
    const link=document.createElement('link')
    link.rel='stylesheet';link.href=new URL('./penfaces.css?v=95c84ee17132',import.meta.url)
    link.fetchPriority='low';document.head.append(link)
   }
   if(!document.querySelector('link[data-workshop]')){
    const link=document.createElement('link')
    link.rel='modulepreload';link.href=new URL('./workshop.js?v=30e88a48fd96',import.meta.url)
    link.dataset.workshop='';document.head.append(link)
   }
   await ensureDocuments()
   if(!root.isConnected)return
   const {workshop}=await import('./workshop.js?v=30e88a48fd96')
   if(!root.isConnected)return
   for(const id of ['browse','example'])$(id).disabled=false
   workshop({root,handlers,showEntry,focusText,translateUI,openTool,tool,tools:byId,features,formatInfo,formatIcon,ic,esc,fmt,home:restore,file:selected,sample:!selected,paintTheme,record})
  }catch(e){
   if(!root.isConnected)return
   loading=false
   for(const id of ['browse','example'])$(id).disabled=false
   status.textContent='Unable to open the workshop. '+e.message;status.classList.add('problem')
  }
 }
}
let mediaRequest,scanRequest,scanner,repair,capture
function closeScanner(){
 capture?.dispose();capture=null
 repair?.dispose()
 repair=null
 scanner?.dispose()
 scanner=null
}
function resetResult(){
 mediaRequest?.abort()
 mediaRequest=null
 scanRequest?.abort()
 scanRequest=null
 if(resultUrl)URL.revokeObjectURL(resultUrl);
 resultUrl=null;
 if($('out')){$('out').hidden=true;$('out').textContent=''}
}
function home(g='Home',clear=true){
 closeScanner()
 version++; resetResult(); working=false; current=null; files=[];edits={};editing=null;
 group=g;if(clear)$('search').value='';closeMenu();draw();window.scrollTo(0,0)
}
function setStatus(msg='',style=''){
 if($('status')){$('status').textContent=msg;$('status').className=style}
}
function err(e){
 setStatus(current?.action?e.message||String(e):current?.id==='unlock'&&/password/i.test(e.message)?'Enter the correct current password for this PDF.':current?.id!=='lock'&&/encrypt|password/i.test(e.message)?'This file is password protected. Choose an unencrypted copy.':/WinAnsi/i.test(e.message)?'This tool supports Latin text only.':e.message||String(e),'bad');
 const msg=$('status');
 if(msg) msg.scrollIntoView({block:'nearest'})
}
function busy(flag,msg=''){
 working=flag;if(!$('run'))return;
 scanner?.busy(flag)
 $('run').disabled=flag||!!(current.need&&!caps[current.need]);
 for(const x of document.querySelectorAll('#sample,#pick,.file button,#reviewText,#editor button,#editor input,#editor select,#editor textarea,#form [data-limit],#form input,#form textarea,#form select'))x.disabled=flag||x.dataset.fixed==='true';
 repair?.busy(flag)
 const feedback=$('status');if(feedback)feedback.setAttribute('aria-busy',String(flag));
 if(flag)setStatus(msg,'busy');else if($('status').className==='busy')setStatus()
}
function field(f){
 const name='f-'+f.name,id=`id="${name}"`;
 let html=`<input ${id} type="${f.kind}" value="${esc(f.value)}" ${f.kind==='number'?`min="${f.low}" max="${f.high}"`:''} autocomplete="off">`;
 if(['brightness','contrast'].includes(f.name)&&current.id==='pdf-brightness-contrast')html+='<input type="range" aria-label="'+esc(f.label)+' slider" min="'+f.low+'" max="'+f.high+'" value="'+f.value+'">'
 if(f.kind==='area')html=`<textarea ${id} rows="5">${esc(f.value)}</textarea>`;
 if(f.kind==='select')html=`<select ${id}>${f.options.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
 return `<label>${esc(f.label)}${html}</label>`;
}
function openTool(id,source){
 if(features.includes(id)||viewers.includes(id))return startWorkshop(id);
 const returnY=window.scrollY
 const cardTop=source?.closest('.cardBatch .card')?.getBoundingClientRect().top
 closeScanner()
 forgetBadges($('main'))
 record(id,'open')
 version++;resetResult(); working=false;closeMenu();current=byId[id];files=[];edits={};editing=null;
 pageMeta(current)
 const t=current,src=t.accept.length>0,edit=!!t.editor;
 $('crumb').innerHTML='Workspace <span>/</span> <b>'+esc(t.group)+'</b>';
 const out=t.out==='format'?'image':t.out?t.out.toUpperCase():'file';
 const launch=`<button id="run" class="primary">${edit?'Apply edits & export':t.action||`Create ${out}`}</button>${t.group==='Media'?'<button id="cancelVideo" class="secondary" hidden>Cancel</button>':''}`;
 const input=`<section class="panel"><h2>${t.many?'Source files':'Source file'}</h2><input type="file" id="picker" accept="${t.accept.map(x=>x==='*'?'':'.'+x).join(',')}" ${t.folder?'webkitdirectory multiple':t.many?'multiple':''} hidden>
 <button id="pick" class="drop">${ic('upload',28)}<strong>Choose ${t.folder?'a folder':t.many?'files':'a file'}</strong><small>or drop here · ${t.accept.map(s=>s==='*'?'Any file':s.toUpperCase()).join(', ')}</small><small class="deviceLine">Processed on your device · Free · No login</small></button>
 <div id="filelist" class="filelist"></div><div class="row"><button id="sample" class="soft">Try a sample</button><button id="clear" class="soft">Clear files</button></div>
 ${id==='unlock'?'<p class="hint">Sample password is Paperdesk1234</p>':''}</section>`;
 let notes=['docx2pdf','pptx2pdf','xlsx2pdf'].includes(id)?'<div class="notice">Check the preview for layout changes or missing objects. '+(id==='xlsx2pdf'?'Excel exports include a search layer for basic Latin text.':'Click a dashed box to edit converted text. Photos and unsupported scripts remain images.')+'</div>':'';
 if(t.group==='Spreadsheets'&&!edit)notes+='<div class="notice">Table exports use values from the first sheet. Recalculate formulas first. Keep the original for formulas and formatting.</div>';
 if(id==='redact')notes+='<div class="notice warn">Redaction covers the entire matching text run. Images, scans and text split between runs can be missed. Verify all pages before sharing.</div>'; if(id==='lock')notes+='<div class="notice">Page copies can omit bookmarks, metadata and embedded files. Store your password safely.</div>';
 if(autoDownload(t))notes+='<p class="hint">Your download starts automatically when the result is ready. You can also save it from the preview.</p>'
 $('main').innerHTML=`<button class="back" id="back">${ic('back',17)} Back to ${group==='History'?'history':'tools'}</button><div class="worktitle">${chip(t)}<h1>${esc(t.title)}</h1>${star(t)}</div><p class="desc">${esc(t.details)}</p>
 <div class="workspace${t.action?' utility '+(t.group==='QR codes'?'qrWorkspace':''):''}">${src?input:''}
 <section class="panel">${`<h2>${t.fields.length?'Settings':edit?'Editing':t.interactive?'Start':'Output'}</h2>`}<div id="form" class="form">${controls(id)}${t.fields.map(field).join('')||(t.interactive?'<p class="hint">Start here or save an offline copy below.</p>':'')||`<p class="hint">${edit?'Choose your document, then select a text item to change.':'A new '+out+' file will be created. The original stays intact.'}</p>`}${!edit?launch:''}</div>${notes}</section>
 ${t.action&&!src?`<section class="utilityTip">${chip(t)}<h2>${t.group!=='QR codes'?(t.fields.length?'Try an example':'Ready to start'):'Made for sharing'}</h2><p>${t.group!=='QR codes'?(t.fields.length?'Run the sample or change the values. Review the result below and save a copy.':'Select the action to begin. Your result appears below and can be saved on this device.'):'Choose a dark color and test the code with your camera before you share it. Anyone with the code can read its contents.'}</p></section>`:!src?'<div class="notice">Edit the example values to get started. Your result appears below, ready to download.</div>':''}</div>
 <section id="editor" class="editor" hidden></section>${edit?`<div class="row">${launch}</div>`:''}<div id="status" role="status"></div><section id="out" class="output" hidden></section>`;
 $('main').insertAdjacentHTML('beforeend',guide(t,catalog,esc));mountRating($('main'));translateUI($('main'));translateUI($('crumb'))
 $('back').onclick=()=>{
  home(group,false)
  // Offscreen rows have estimated heights. Restore the clicked card, not
  // just an old absolute offset, when returning to a large result set.
  const anchor=cardTop!=null&&$('main').querySelector('.grid [data-open="'+id+'"]')
  if(!anchor)return window.scrollTo(0,returnY)
  anchor.scrollIntoView({block:'center',behavior:'instant'})
  window.scrollBy(0,anchor.closest('.card').getBoundingClientRect().top-cardTop)
 }
 if(src){
  $('sample').hidden=!t.samples.length&&!['gif-frames','epub-to-pdf'].includes(id)
  const zone=$('pick');
  if(id==='extract-signature'||id==='image-viewer'){
   capture=captureTool(id==='extract-signature',zone,async()=>{
    await ensureDocuments()
    return import('./engine.js?v=7fd90c0d9898')
   },byId,()=>{resetResult();setStatus()},err)
  }
  if(id==='photo-watermark-remover'||id==='video-watermark-remover'){
   repair=mountRepair(t.out==='webm',zone,()=>{resetResult();setStatus()},err)
  }
  if(id==='scanpdf'){
   scanner=mountScanner({zone,list:$('filelist'),icon:ic,
    add:set=>{if(!working)inputFiles(set)},
    replace:set=>{if(!working)inputFiles(set,true,null)}
   })
  }
  zone.onclick=()=>$('picker').click();
  $('picker').onchange=e=>{inputFiles([...e.target.files]);e.target.value=''};
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('hover')};
  zone.ondragleave=()=>zone.classList.remove('hover');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('hover');if(!working)inputFiles([...e.dataTransfer.files])};
  $('sample').onclick=async()=>{
   const v=version;busy(true,'Opening sample…');
   try{
    const set=await Promise.all(t.samples.map(async name=>{const res=await fetch(new URL('./samples/'+name,import.meta.url).href);if(!res.ok)throw Error('Sample unavailable. Reload and try again.');return new File([await res.blob()],name)}));
    if(v!==version)return;
    if(t.pdfKit==='text'){
     await ensureDocuments()
     const doc=await window.PDFLib.PDFDocument.create()
     const p=doc.addPage([480,360])
     const lines=id==='pdf-email-extractor'?['Support team: help@example.org','press@example.org','Help@example.org']:['Welcome to the workshop.','Today we will prepare a short transcript.','Check the timing before exporting.']
     lines.forEach((s,i)=>p.drawText(s,{x:30,y:300-i*40,size:16}))
     set[0]=new File([await doc.save()],'example.pdf',{type:'application/pdf'})
     if(v!==version)return
    }
    if(id==='gif-frames'){
     const gif=Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='),x=>x.charCodeAt(0))
     set.push(new File([gif],'sample.gif',{type:'image/gif'}))
    }
    if(id==='epub-to-pdf'){
     await ensureDocuments()
     if(v!==version)return
     const zip=new JSZip()
     zip.file('mimetype','application/epub+zip',{compression:'STORE'})
     zip.file('META-INF/container.xml','<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
     zip.file('book.opf','<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="book"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>A short walk</dc:title><dc:language>en</dc:language><dc:identifier id="book">sample</dc:identifier></metadata><manifest><item id="intro" href="start.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="intro"/></spine></package>')
     zip.file('start.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><head><title>A short walk</title></head><body><h1>A short walk</h1><p>We arrived at the river before sunrise. The first ferry had just left the bank.</p></body></html>')
     set.push(new File([await zip.generateAsync({type:'blob'})],'sample.epub'))
     if(v!==version)return
    }
    busy(false);
    if(id==='unlock')$('f-password').value='Paperdesk1234';
    inputFiles(set,true,'sample')
   }catch(e){if(v===version){busy(false);err(e)}}
  };
  $('clear').onclick=()=>{if(!working)inputFiles([],true)};
 }
 setupLimit(id,$('form'))
 $('form').oninput=e=>{resetResult();setStatus();if(e.target.id==='f-tone')scanner?.render(files)};
 if(t.id==='pdf-brightness-contrast')for(const bar of $('form').querySelectorAll('input[type=range]')){
  const field=bar.previousElementSibling
  bar.oninput=()=>field.value=bar.value
  field.oninput=()=>bar.value=field.value
 }
 $('run').onclick=execute;
 busy(false);
 window.scrollTo(0,0)
}
import {reviewPDF} from './pdf-review.js?v=21d5918786c4'
function inputFiles(set,replace=false,action='input'){
 const t=current;
 if(set.some(f=>!f.size))return err(Error('This file is empty. Choose a file with content.'));
 if(!t.many&&set.length>1)return err(Error('Choose one file.'));
 if(set.some(f=>!t.accept.includes('*')&&!t.accept.includes(f.name.split('.').pop().toLowerCase())))return err(Error('Unsupported file format.'));
 const incoming=t.many&&!replace?[...files,...set]:set;
 if(!t.folder&&incoming.length>30)return err(Error('Use up to 30 files.'));
 if(set.length&&action)record(t.id,action)
 version++; files=incoming;edits={};editing=null;setStatus();resetResult();
 $('editor').hidden=true;
 if(scanner){scanner.render(files);return}
 capture?.load(files[0])
 repair?.load(files[0])
 $('filelist').innerHTML=files.map((f,i)=>`<div class="file"><span>${i+1}. ${esc(f.name)}</span><small>${fmt(f.size)}</small>${i>0?`<button class="iconbtn" data-up="${i}" aria-label="Move up">${ic('menu',16)}</button>`:''}<button class="iconbtn" data-remove="${i}" aria-label="Remove file">${ic('close',16)}</button></div>`).join('');
 if(t.pdfKit){
  $('run').disabled=!files.length
  if(files.length)reviewPDF(t,work,()=>{resetResult();setStatus()})
 }
 if(files.length&&isScanTool(t))execute()
}
function isScanTool(t){return t.id==='ocr'||t.id==='searchpdf'}

// Draw a small local preview, reusing the rendered PDF page already sent to OCR.
function scanPreview(opts){
 const frame=document.createElement('div'),preview=document.createElement('canvas')
 frame.className='ocrPreview'
 frame.setAttribute('aria-busy','true')
 frame.append(preview)
 $('filelist').append(frame)
 const draw=(source,page,total)=>{
  if(!frame.isConnected||opts.signal.aborted)return
  const scale=Math.min(1,1024/source.width,1250/source.height)
  preview.width=Math.max(1,Math.round(source.width*scale))
  preview.height=Math.max(1,Math.round(source.height*scale))
  preview.getContext('2d').drawImage(source,0,0,preview.width,preview.height)
  if(page)setStatus('Scanning page '+page+' of '+total+'…','busy')
 }
 opts.onScanPage=draw
 frame.scrollIntoView({block:'nearest'})
 return frame
}
async function work(action='run',options={},set=files){
 const selected=current
 await ensureDocuments()
 const {browserJob}=await import('./engine.js?v=7fd90c0d9898')
 options.signal?.throwIfAborted()
 return browserJob(selected,set,options,action)
}
function previewText(view,model,file){
 const im=view.querySelector('img'),sheet=document.createElement('div'),help=document.createElement('p')
 sheet.className='previewSheet'
 sheet.style.maxWidth=Math.min(1040,model.w*1.5)+'px'
 help.className='hint'
 help.textContent=model.items.length?'Click outlined text to edit it. Download the changed copy from the PDF editor.':'Open the PDF editor and choose Select. Drag over the text, then click inside the box to edit.'
 im.replaceWith(help,sheet)
 sheet.append(im)
 for(const item of model.items){
  const hit=document.createElement('button')
  hit.type='button'
  hit.className='previewText'
  hit.title='Edit '+item.text
  hit.setAttribute('aria-label',hit.title)
  Object.assign(hit.style,{left:item.x/model.w*100+'%',top:item.y/model.h*100+'%',width:item.w/model.w*100+'%',height:item.h/model.h*100+'%'})
  hit.onclick=()=>startWorkshop('pdfedit',file,false,{page:model.index,key:item.key})
  sheet.append(hit)
 }
}
async function execute(){
 if(working)return;
 const t=current,v=version;
 if(t.accept.length&&!files.length)return err(Error('Choose a file or try a sample.'));
 if(t.editor&&!Object.keys(edits).length)return err(Error('Select a text item and make a change before exporting.'));
 const opts={edits};
 if(t.pdfKit==='text'){
  if(!$('reviewText'))return err(Error('Review the extracted text first.'))
  opts.reviewText=$('reviewText').value
 }
 if(repair){
  try{opts.marks=repair.selection()}catch(e){return err(e)}
 }
 try{opts.targetBytes=readLimit($('form'))}catch(e){$('limitValue')?.focus();return err(e)}
 for(const f of t.fields){
  const x=$('f-'+f.name);
  if(!x.reportValidity())return;
  opts[f.name]=x.value
 }
 resetResult()
 const media=t.group==='Media',scanning=isScanTool(t)
 busy(true,scanning?'Scanning English text on this device…':'Processing on this device…')
 let frame
 if(t.id==='scanpdf'){
  opts.angles=scanner.angles()
  scanRequest=new AbortController()
  opts.signal=scanRequest.signal
  opts.progress=(n,total)=>{if(v===version)setStatus('Creating PDF · Page '+n+' of '+total,'busy')}
 }
 if(scanning){
  scanRequest=new AbortController()
  opts.signal=scanRequest.signal
  $('filelist').querySelector('.ocrPreview')?.remove()
  frame=scanPreview(opts)
 }
 if(media){
  const controller=mediaRequest=new AbortController()
  opts.signal=controller.signal
  opts.progress=n=>{if(v===version)setStatus('Recording · '+n+'% · Keep this tab visible','busy')}
  $('cancelVideo').hidden=false
  $('cancelVideo').onclick=()=>controller.abort()
 }
 try{
  const f=capture?await capture.output(opts):await work('run',opts)
  if(!f)return
  if(v!==version||opts.signal?.aborted)return;
  const ext=f.name.split('.').pop();
  resultUrl=URL.createObjectURL(f);record(t.id,'create')
  const old=files.reduce((n,x)=>n+x.size,0);
  const change=t.group==='Optimize'&&old?' · '+(old===f.size?'Size unchanged':Math.round(Math.abs(1-f.size/old)*100)+'% '+(old>f.size?'smaller':'larger')):'';
  const box=$('out');
  box.hidden=false;
  box.innerHTML=`<div class="row"><div><h2>Ready to download</h2><small>${esc(f.name)} · ${fmt(f.size)}${change}</small></div><div class="actions">${t.accept.includes(ext)&&!t.many&&t.id!=='unlock'?'<button id="reuse" class="secondary">Use result</button>':''}<a class="primary" download="${esc(f.name)}" href="${resultUrl}"> Download ${ext.toUpperCase()}</a></div></div><div id="preview"></div>`;
  if(opts.targetBytes){
   const report=document.createElement('div'),met=f.size<opts.targetBytes
   report.className='notice'+(met?'':' warn')
   report.setAttribute('role','status')
   report.textContent=(met?'Target met':'Target not met')+' · '+old.toLocaleString()+' → '+f.size.toLocaleString()+' bytes. Target under '+opts.targetBytes.toLocaleString()+' bytes.'+(old<opts.targetBytes&&old===f.size?' Original already fits.':!met?' Try a larger limit.':'')
   box.querySelector('.row').after(report)
  }
  box.querySelector('a[download]').onclick=()=>{
   record(t.id,'download')
   setStatus('Saving a local copy · '+fmt(f.size))
  }
  if(autoDownload(t)){
   try{
    box.querySelector('a[download]').click()
    setStatus('Download requested. If it did not start, use the Download button below.')
   }catch{setStatus('Use the Download button below to save your file.')}
  }
  if($('reuse'))$('reuse').onclick=()=>inputFiles([f],true,'reuse');
  if(['pdf','docx','pptx','xlsx'].includes(ext)&&t.id!=='lock'){
   const b=document.createElement('button');b.className='secondary';b.textContent='Open editor';b.onclick=()=>openAny(f);box.querySelector('.actions').prepend(b)
  }
  if(ext==='html'){
   const frame=document.createElement('iframe')
   frame.title='Offline HTML preview'
   frame.setAttribute('sandbox',t.interactive?'allow-scripts':'')
   frame.style.cssText='width:100%;height:440px;border:0;background:white'
   frame.src=resultUrl
   $('preview').append(frame)
  }else if(ext==='webm'||ext==='wav'){
   const player=document.createElement(ext==='wav'?'audio':'video')
   player.controls=true;player.style.maxWidth='100%';player.src=resultUrl
   $('preview').append(player)
  }else if(['txt','md','csv','json','js','css','tsv','srt','vtt','sql','ts','xml','yml','jsx'].includes(ext)){
   const pre=document.createElement('pre');pre.textContent=await f.slice(0,26000).text();if(v!==version)return;
   if(f.size>26000)pre.textContent+='\n… Download for the full result.';
   $('preview').append(pre)
   if(t.toolbox&&ext==='css'&&pre.textContent.startsWith('.preview {')){
    const preview=document.createElement('div')
    preview.className='cssSample'
    const demo=document.createElement('div')
    demo.textContent='Preview'
    demo.style.cssText=pre.textContent.slice(10,pre.textContent.lastIndexOf('}'))
    if(t.id==='css-grid-builder'){
     demo.textContent=''
     for(let i=0;i<Math.min(30,opts.n*opts.m);i++){
      const tile=document.createElement('span');tile.textContent=String(i+1);demo.append(tile)
     }
    }
    preview.append(demo);pre.before(preview)
   }
   const copy=document.createElement('button')
   copy.className='secondary';copy.textContent='Copy result'
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(await f.text());copy.textContent='Copied ✓'}
    catch{copy.textContent='Select text and copy manually'}
   }
   box.querySelector('.actions').prepend(copy)
  }else if(['jpg','png','webp','bmp','svg','gif'].includes(ext)){
   const im=new Image();im.src=resultUrl;im.alt='Output preview';$('preview').append(im)
  }else if(ext==='pdf'&&t.id!=='lock'){
   async function show(i){
    const url=resultUrl;
    const view=$('preview');view.innerHTML='<p class="hint">Rendering preview…</p>';
    try{
     const data=await work('page',{page:i,selectable:['docx2pdf','pptx2pdf'].includes(t.id)},[f]);
     if(v!==version||url!==resultUrl)return;
     view.innerHTML=`<div class="actions"><button id="oprev" class="iconbtn" aria-label="Previous result page" ${i?'':'disabled'}>Prev</button>Page ${i+1} of ${data.count}<button id="onext" class="iconbtn" aria-label="Next result page" ${i+1<data.count?'':'disabled'}>Next</button></div><img alt="Rendered result" src="data:image/png;base64,${data.image}">`;
     if(data.model)previewText(view,data.model,f)
     $('oprev').onclick=()=>show(i-1);$('onext').onclick=()=>show(i+1)
    }catch{view.textContent='Preview unavailable. Open the downloaded PDF to review it.'}
   }
   show(editing?.page||0)
  }
  box.scrollIntoView({block:'start',behavior:'smooth'})
 }catch(e){if(v===version){record(t.id,'failed');err(media&&opts.signal.aborted?Error('Operation canceled or timed out.'):e)}}
 finally{
  frame?.setAttribute('aria-busy','false')
  if(v===version){
   if(scanning||t.id==='scanpdf')scanRequest=null
   if(media)$('cancelVideo').hidden=true
   busy(false)
  }
 }
}

function showHelp(){
 $('info').innerHTML=`<h2>PDFWITHLOVE for the web</h2><p>Choose one of ${catalog.length} tools and try a sample, or select a file from this device. Download your result before leaving the tool.</p>
 <p>The website loads the tools over the internet. Your browser processes documents on this device. Keep the tab open until your file is ready. Favorites, theme and recent activity are saved in this browser. You can pause or clear activity under History.</p>
 <p>Use trusted files. Each job supports up to 30 files and up to 100 pages per PDF. Large jobs can exceed the memory on your device. Some edits may invalidate digital signatures.</p>
 <p>In the workshop, apply a change and keep editing the same file. Undo and Redo are available until you leave. Download a copy to keep changes. Complex Office formats may look different.</p>
 <p><a href="./assets/NOTICES.txt" target="_blank" rel="noopener">Open source notices</a></p>`;
 $('dialog').showModal()
}
async function init(){
 const res=await fetch(new URL('./catalog.json?v=ea2d2bf402c6',import.meta.url).href);
 const data=await res.json();catalog=data.tools;groups=data.groups;token=data.token;caps={};
 const date=new Date();catalog.find(t=>t.id==='plan').fields.find(f=>f.name==='date').value=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10);byId=Object.fromEntries(catalog.map(t=>[t.id,t]));
 categoryCounts=groups.map(g=>catalog.filter(t=>t.group===g).length)
 navigation(catalog,features,groups,esc);$('brand').onclick=()=>home();
 const ids=new Set(catalog.map(t=>t.id))
 stars=new Set([...stars].filter(id=>ids.has(id)))
 log=createActivityLog(ids,store)
 $('local').onclick=showHelp;paintTheme()
 window.addEventListener('storage',e=>{
  if(e.key==='paperdeskTheme'||e.key===null){
   document.documentElement.dataset.theme=e.newValue==='dark'?'dark':'light'
   paintTheme()
  }
  if(log.sync(e.key)){
   $('clearHistoryDialog')?.close('cancel')
   if(!current&&group==='History'&&!$('search').value.trim())draw()
   else nav()
  }
 })
 $('menu').innerHTML=ic('menu',22);$('menu').onclick=()=>document.body.classList.add('menu-open');
 $('scrim').onclick=closeMenu;$('glass').innerHTML=ic('search',18);
 const drop=document.createElement('div');drop.id='searchDrop';drop.className='searchDrop';drop.setAttribute('role','listbox');drop.hidden=true
 document.body.append(drop)
 const placeDrop=()=>{
  const r=$('searchlabel').getBoundingClientRect()
  drop.style.top=(Math.max(54,r.bottom)+8)+'px'
  if(window.innerWidth>740){drop.style.left='auto';drop.style.right=Math.max(12,window.innerWidth-r.right)+'px'}
 }
 let dropIdx=-1,dropHits=[]
 const hi=(text,q)=>{
  if(!q)return esc(text)
  const idx=text.toLowerCase().indexOf(q.toLowerCase())
  if(idx<0)return esc(text)
  return esc(text.slice(0,idx))+'<mark>'+esc(text.slice(idx,idx+q.length))+'</mark>'+esc(text.slice(idx+q.length))
 }
 const closeDrop=()=>{drop.hidden=true;dropIdx=-1}
 const renderDrop=()=>{
  const q=$('search').value.trim(),ql=q.toLowerCase()
  if(!ql){
   dropHits=catalog.filter(t=>['pdfedit','docedit','compress','merge','ai-summarize','ai-image-analyze','imgpdf','ocr'].includes(t.id)).slice(0,8)
  }else{
   const scored=catalog.map(t=>{
    const tl=t.title.toLowerCase(),gl=t.group.toLowerCase()
    const hay=[tl,gl,...t.accept,t.out,t.details.toLowerCase()].join(' ')
    const words=ql.split(/\s+/).filter(Boolean)
    if(!words.every(w=>hay.includes(w)))return null
    const score=tl.startsWith(ql)?0:tl.includes(ql)?1:gl.includes(ql)?2:3
    return {t,score}
   }).filter(Boolean).sort((a,b)=>a.score-b.score||a.t.title.localeCompare(b.t.title))
   dropHits=scored.slice(0,8).map(x=>x.t)
  }
  dropIdx=-1
  if(!dropHits.length){
   drop.innerHTML=`<div class="searchDropHead">No tools matching “${esc(q)}”</div>`
   placeDrop();drop.hidden=false;return
  }
  drop.innerHTML=`<div class="searchDropHead">${ql?'Suggestions':'Popular & AI tools'}</div>`+
   dropHits.map((t,i)=>`<button type="button" class="searchDropItem" role="option" data-drop="${esc(t.id)}" data-idx="${i}"><span class="searchDropIcon">${chip(t)}</span><span class="searchDropMeta"><strong>${hi(t.title,q)}</strong><small>${esc(t.details)}</small></span><span class="searchDropGroup">${esc(t.group)}</span></button>`).join('')+
   (ql?`<button type="button" class="searchDropFoot" id="searchDropAll">See all results for “${esc(q)}” →</button>`:'')
  placeDrop();drop.hidden=false
 }
 drop.addEventListener('pointerdown',e=>e.preventDefault())
 drop.addEventListener('click',e=>{
  const item=e.target.closest('[data-drop]')
  if(item){e.stopPropagation();closeDrop();openTool(item.dataset.drop);return}
  if(e.target.closest('#searchDropAll')){e.stopPropagation();closeDrop();home(group,false)}
 })
 const openSearch=(focus=true)=>{$('searchlabel').classList.add('open');renderDrop();if(focus)requestAnimationFrame(()=>$('search').focus())}
 $('searchlabel').onclick=e=>{if(!$('searchlabel').classList.contains('open')){e.preventDefault();openSearch(true)}}
 $('search').onfocus=()=>renderDrop()
 $('search').onblur=()=>{setTimeout(()=>{closeDrop();if(!$('search').value.trim())$('searchlabel').classList.remove('open')},120)}
 // Coalesce rapid typing and IME updates without an artificial debounce.
 let searchFrame
 $('search').oninput=()=>{
  renderDrop()
  cancelAnimationFrame(searchFrame)
  const v=version
  searchFrame=requestAnimationFrame(()=>{
   if(v===version&&!document.body.classList.contains('working'))home(group,false)
  })
 }
 $('search').onkeydown=e=>{
  if(drop.hidden)return
  const items=[...drop.querySelectorAll('.searchDropItem')]
  if(e.key==='ArrowDown'&&items.length){e.preventDefault();dropIdx=(dropIdx+1)%items.length}
  else if(e.key==='ArrowUp'&&items.length){e.preventDefault();dropIdx=(dropIdx-1+items.length)%items.length}
  else if(e.key==='Enter'&&dropIdx>=0&&items[dropIdx]){e.preventDefault();const id=items[dropIdx].dataset.drop;closeDrop();openTool(id);return}
  else if(e.key==='Escape'){closeDrop();return}
  else return
  items.forEach((el,i)=>el.classList.toggle('active',i===dropIdx))
  items[dropIdx]?.scrollIntoView({block:'nearest'})
 }
 document.addEventListener('click',e=>{
  const contact=e.target.closest('a[href$="#contact"]')
  if(contact&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&contact.href===location.href&&(!current&&group!=='Home'||current||document.body.classList.contains('working')||!$('contact'))){
   e.preventDefault();location.reload();return
  }
  const b=e.target.closest('button,a[data-nav],a[data-open]');if(!b||b.disabled||document.body.classList.contains('working'))return
  if(b.tagName==='A'){
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return
   e.preventDefault()
  }
  const a=b.dataset;
  if(a.forget!==undefined){log.remove(Number(a.forget));draw();return}
  if(a.nav){home(a.nav);return}
  if(a.open){openTool(a.open,b);return}
  if(a.sort){sort=a.sort;draw()}
  if(a.star){
   if(stars.has(a.star))stars.delete(a.star);else stars.add(a.star);
   storage.save([...stars]);record(a.star,stars.has(a.star)?'star':'unstar')
   const count=$('nav').querySelector('[data-nav="Favorites"] .num')
   if(count)count.textContent=stars.size
   if(!current&&group==='Favorites')draw();
   else b.outerHTML=star(byId[a.star])
  }
  if(a.remove!==undefined)inputFiles(files.filter((_,i)=>i!==Number(a.remove)),true,null);
  if(a.up){const i=Number(a.up);[files[i-1],files[i]]=[files[i],files[i-1]];inputFiles(files,true,null)}

 });
 document.addEventListener('keydown',e=>{
  if(document.body.classList.contains('working')||$('clearHistoryDialog')?.open)return; if(e.key==='Escape'){closeMenu();if(!$('search').value.trim())$('searchlabel').classList.remove('open')}
  if(e.key==='/'&&$('searchlabel').offsetWidth&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!$('dialog').open){e.preventDefault();openSearch(true)}
 });
}
init().then(async()=>{
 const params=new URLSearchParams(location.search)
 if(location.hash.startsWith('#pwl=')){
  const {invitation,receiveRequest}=await import('./delivery.js?v=a5f438b62756')
  const request=invitation(location.hash)
  if(request){
   draw()
   receiveRequest(request,(file,mode)=>startWorkshop('pdfedit',file,false,{request:mode}))
   return
  }
 }
 if(location.hash==='#contact'){
  draw()
  const panel=$('contact')
  panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'})
  return
 }
 const id=params.get('tool')
 if(['Favorites','History'].includes(params.get('view')))return home(params.get('view'))
 if(params.has('q')||params.has('all')){
  $('search').value=(params.get('q')||'').trim().slice(0,90)
  if($('search').value)$('searchlabel').classList.add('open')
  home('All tools',false)
  return
 }
 if(id&&Object.hasOwn(byId,id)&&!features.includes(id)&&!viewers.includes(id)){
  nav();return openTool(id)
 }
 draw()
 if(id&&Object.hasOwn(byId,id))return openTool(id)
 if(location.hash==='#why-choose') $('why-choose')?.scrollIntoView({block:'start'})
}).catch(()=>{$('main').textContent='Could not load the tools. Check your connection and reload.'}).finally(()=>document.documentElement.classList.remove('pwlLoading'));

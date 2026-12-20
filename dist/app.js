import {navigation,guide} from './guide.js?v=c259a758be0b'
import {platforms,videoSource} from './webfiles.js?v=0a6c7813ad16'
import {translateUI} from './language.js?v=d5d6e852957b'
import {browserJob} from './engine.js?v=45d48f146f5a'
import {features,visibleTools,createActivityLog,displayHistory} from './library.js?v=ec8fa9d72795'
import {symbols,toolIcon} from './icons.js?v=7954fe3330b3'
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 house:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 folder:'M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z M3 10h18',
 play:'M9 7l8 5-8 5Z M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
 bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
 undo:'M4 5v6h6M4 11q3-7 10-5a7 7 0 1 1-2 14',redo:'M20 5v6h-6m6 0q-3-7-10-5a7 7 0 1 0 2 14',
 pen:'M4 20c-3-8 6-20 8-16s-7 17-6 15 7-10 8-6-1 8 3 4l4-4',
 rect:'M4 5h16v14H4z', high:'M3 21h14M8 16l-3-3L16 2l6 6-11 11zM6 14l-4 4h8',text:'M4 7V4h16v3M12 4v16M8 20h8',
 fit:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M7 12h10',
 minus:'M5 12h14',check:'M4 13l5 5L20 6',history:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l4 2',

 ...symbols,
 star:'M12 2.6 15 9l7 .9-5.2 5 1.3 7-6.1-3.5-6.1 3.5 1.3-7-5.2-5L9 9Z',
 pages:'M8 3h9l4 4v11H8zM16 3v5h5M4 7v15h13',
 edit:'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M9 15l1-4L19 2l3 3-9 9z',
 swap:'M3 7h17l-4-4M21 17H4l4 4',
 optimize:'M4 4l6 6m0-6v6H4m16 10-6-6m6 0h-6v6M14 4h6v6M10 20H4v-6',
 shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',
 word:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h5',
 slides:'M2 4h20M4 4v13h16V4M12 17v4m-4 0h8M8 13v-2m4 2V7m4 6V9',
 sheet:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
 image:'M3 3h18v18H3zM3 17l5-5 4 4 4-6 5 7M9 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 study:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 search:'M17 10.5A6.5 6.5 0 1 1 4 10.5a6.5 6.5 0 1 1 13 0M15 15l6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3q-2 1-2 2.7m0 3h.01',
 arrow:'M5 12h14m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 up:'M12 20V4M6 10l6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',close:'M6 6l12 12M6 18 18 6',
 merge:'M3 4h4a5 5 0 0 1 5 5v11m9-16h-4a5 5 0 0 0-5 5M7 15l5 5 5-5',
 split:'M12 21V11Q12 6 6 6H2m4-4L2 6l4 4m6 1q0-5 6-5h4m-4-4 4 4-4 4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
 compress:'M3 3l7 7M4 10h6V4m11 17-7-7m6 0h-6v6M3 21l7-7m-6 0h6v6M21 3l-7 7m6 0h-6V4',
 rotate:'M20 9a8 8 0 1 0 .2 6M20 3v6h-6',
 upload:'M12 16V3M6 9l6-6 6 6M4 15v5h16v-5',download:'M12 3v13m-6-6 6 6 6-6M4 16v5h16v-5',
 menu:'M3 6h18M3 12h18M3 18h18',
 crop:'M6 3v15h15M3 6h15v15',delete:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 add:'M4 12h16M12 4v16',ocr:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M8 8h8m-4 0v8m-2 0h4',
 hash:'M4 8h17M3 16h17M10 3 7 21M17 3l-3 18'
};
function ic(n,s=19){return `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]||paths.pages}"/></svg>`}
const icons=['pages','edit','swap','optimize','shield','word','slides','sheet','image','study'];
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
 const count=document.querySelector('[data-nav="History"] .num')
 if(count)count.textContent=log.events.length
}
function activityScreen(){
 $('main').innerHTML=displayHistory(log,byId,chip,ic,esc)
 $('clearLog').onclick=()=>{
  if(!confirm('Clear activity history in this browser? Your files and favorites will stay unchanged.'))return
  log.clear();draw()
 }
 $('pauseLog').onclick=()=>{log.pause(!log.paused);draw()}
}
let catalog,groups,token,caps,byId,group='Home',sort='Popular',current,files=[],edits={},resultUrl,editing,version=0,working=false;
const storage={get(){try{return JSON.parse(localStorage.paperdeskStars||'[]')}catch{return []}},save(x){try{localStorage.paperdeskStars=JSON.stringify(x)}catch{}}};
const savedStars=storage.get()
let stars=new Set(Array.isArray(savedStars)?savedStars:[]);
let returnY=0
const closeMenu=()=>document.body.classList.remove('menu-open');
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
function chip(t){return toolIcon(t,groups.indexOf(t.group),ic)}

const formatInfo=[['PDF','PDF editor','#ef6159','M8 17c4-7 6-16 4-14s-1 11 6 12-5-5-12 1 2 3 2 1Z'],['DOCX','Word editor','#4385ed','M4 6l4 13 4-11 4 11 4-13'],['PPTX','PowerPoint editor','#f38a42','M10 4a8 8 0 1 0 10 10H10ZM14 3v7h7q-1-6-7-7Z'],['XLSX','Excel editor','#22a576','M6 5l12 14M18 5 6 19']]
function formatIcon(i){
 let [ext,title,c,path]=formatInfo[i]
 return `<svg aria-hidden="true" class="fileart" width="54" height="56" viewBox="0 0 54 56"><path d="M13 4h21l11 11v31q0 6-6 6H13q-6 0-6-6V10q0-6 6-6" fill="${c}" opacity=".19"/><path d="M34 4v8q0 4 4 4h7Z" fill="${c}" opacity=".55"/><rect x="2" y="15" width="33" height="32" rx="7" fill="${c}"/><path transform="translate(6 19)" d="${path}" stroke="white" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 24h4m-4 6h4m-4 6h4" stroke="${c}" opacity=".6" stroke-width="2"/></svg>`
}
function nav(){
 const links=['Home','All tools','Favorites','History',...groups]
 const marks=['house','grid','star','history',...icons]
 const counts=['',catalog.length,stars.size,log.events.length]
 $('nav').innerHTML=links.map((g,i)=>{
  const selected=g===group&&!$('search').value.trim()
  const count=counts[i]??catalog.filter(t=>t.group===g).length
  return (i===4?'<div class="kicker">Categories</div>':'')+`<button class="navitem ${selected?'selected':''}" ${selected?'aria-current="page"':''} data-nav="${esc(g)}">${ic(marks[i])}${esc(g)}<span class="num">${count}</span></button>`
 }).join('')
 translateUI()
}
function star(t){return `<button class="iconbtn star ${stars.has(t.id)?'active':''}" data-star="${t.id}" aria-pressed="${stars.has(t.id)}" aria-label="Favorite ${esc(t.title)}">${ic('star',17)}</button>`}
function draw(){
 nav();
 const query=$('search').value.trim().toLowerCase();
 const home=group==='Home'&&!query;
 $('crumb').innerHTML='Workspace <span>/</span> <b>'+esc(query?'Search':group)+'</b>';

 if(!query&&group==='History')return activityScreen()
 const feat=features.map((id,i)=>`<button data-open="${id}" class="editorlink">${formatIcon(i)}<span><strong>${formatInfo[i][1]}</strong><small>${['Edit and annotate','Write and format','Design slides','Edit cells'][i]}</small></span></button>`).join('')
 const hero=`<section class="hero" id="hero"><div><h1>Document workshop</h1><p>Edit, convert and organize your files in one place.</p><div class="heroactions"><button class="primary" id="openAny">${ic('folder',19)} Open file</button><button class="secondary" id="demo">${ic('play',18)} Try a sample</button></div></div><img src="./workshop.svg" alt=""></section>
 <div class="sec quick"><h2>Editors</h2></div><section class="editorlinks">${feat}</section>`
 const items=visibleTools(catalog,group,query,sort,stars)
 const cards=items.map(t=>`<article class="card"><button class="launch" data-open="${t.id}">${chip(t)}<strong>${esc(t.title)}</strong><small>${esc(t.details)}</small></button>${star(t)}</article>`).join('');
 const title=query?'Search results':group;

 $('main').innerHTML=`${home?hero:`<section class="intro"><h1>${title==='All tools'?'<span class="librarymark">'+ic('grid',26)+'</span>':''}${esc(title)}</h1><p>${query?items.length+' matches for “'+esc($('search').value)+'”':group==='Favorites'?'Your starred tools are saved in this browser.':items.length+' tools · Choose a tool to begin.'}</p></section>`}
 <div class="sec"><h2>${home?'Popular tools':title==='All tools'?'Tool library':'Tools'}</h2>${home?`<button class="seeall" data-nav="All tools">View all ${catalog.length} tools</button>`:`<div class="segment">${['Popular','A–Z'].map(x=>`<button class="${x===sort?'on':''}" data-sort="${x}" aria-pressed="${x===sort}">${x}</button>`).join('')}</div>`}</div>
 <section class="grid">${cards||'<div class="empty">No matching tools found. <button class="soft" data-nav="All tools">Show all tools</button></div>'}</section>
`
 translateUI()
 if(home){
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
 input.type='file';input.accept='.docx,.pdf,.xlsx,.pptx'
 input.onchange=()=>openAny(input.files[0]);input.click()
}
function openAny(file){
 if(!file)return
 const id=features.find(id=>byId[id].accept.includes(file.name.split('.').pop().toLowerCase()))
 if(id)startWorkshop(id,file)
 else{$('info').innerHTML='<h2>Choose an editable file</h2><p>Open a PDF, DOCX, PPTX or XLSX here. For other formats, choose a tool in All tools.</p>';$('dialog').showModal()}
}
async function startWorkshop(id,file,sample=false){
 closeMenu()
 const originY=window.scrollY,focus=document.activeElement
 const restore=()=>{
  if(group==='History'&&!current&&!$('search').value.trim())draw()
  if(focus?.isConnected)focus.focus({preventScroll:true})
  window.scrollTo(0,originY)
 }
 const v=version
 try{
  const {workshop}=await import('./workshop.js?v=3954c726a008')
  if(v!==version||document.body.classList.contains('working'))return
  workshop({guide,translateUI,openTool,tool:byId[id],tools:byId,features,formatInfo,formatIcon,ic,esc,fmt,home:restore,file,sample,paintTheme,record})
 }catch(e){$('info').textContent='Unable to open the workshop. '+e.message;$('dialog').showModal()}
}
let videoRequest
function resetResult(){
 videoRequest?.abort()
 videoRequest=null
 if(resultUrl)URL.revokeObjectURL(resultUrl);
 resultUrl=null;
 if($('out')){$('out').hidden=true;$('out').textContent=''}
}
function home(g='Home',clear=true){
 version++; resetResult(); working=false; current=null; files=[];edits={};editing=null;
 group=g;if(clear)$('search').value='';closeMenu();draw();window.scrollTo(0,0)
}
function setStatus(msg='',style=''){
 if($('status')){$('status').textContent=msg;$('status').className=style}
}
function err(e){
 setStatus(current?.id==='unlock'&&/password/i.test(e.message)?'Enter the correct current password for this PDF.':current?.id!=='lock'&&/encrypt|password/i.test(e.message)?'This file is password protected. Choose an unencrypted copy.':/WinAnsi/i.test(e.message)?'This tool supports Latin text only.':e.message||String(e),'bad');
 const msg=$('status');
 if(msg) msg.scrollIntoView({block:'nearest'})
}
function busy(flag,msg=''){
 working=flag;if(!$('run'))return;
 $('run').disabled=flag||!!(current.need&&!caps[current.need]);
 for(const x of document.querySelectorAll('#sample,#pick,.file button,#editor button,#editor input,#editor select,#editor textarea,#form input,#form textarea,#form select'))x.disabled=flag||x.dataset.fixed==='true';
 const feedback=$('status');if(feedback)feedback.setAttribute('aria-busy',String(flag));
 if(flag)setStatus(msg,'busy');else if($('status').className==='busy')setStatus()
}
function field(f){
 const name='f-'+f.name,id=`id="${name}"`;
 let html=`<input ${id} type="${f.kind}" value="${esc(f.value)}" ${f.kind==='number'?`min="${f.low}" max="${f.high}"`:''} autocomplete="off">`;
 if(f.kind==='area')html=`<textarea ${id} rows="5">${esc(f.value)}</textarea>`;
 if(f.kind==='select')html=`<select ${id}>${f.options.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
 return `<label>${esc(f.label)}${html}</label>`;
}
function openTool(id){
 if(features.includes(id))return startWorkshop(id);
 returnY=window.scrollY;record(id,'open')
 version++;resetResult(); working=false;closeMenu();current=byId[id];files=[];edits={};editing=null;
 const t=current,src=t.accept.length>0,edit=!!t.editor;
 $('crumb').innerHTML='Workspace <span>/</span> <b>'+esc(t.group)+'</b>';
 const out=t.out==='format'?'image':t.out?t.out.toUpperCase():'file';
 const launch=id==='video'?'<button id="run" class="primary">Fetch video</button><button id="cancelVideo" class="secondary" hidden>Cancel</button>':`<button id="run" class="primary">${edit?'Apply edits & export':`Create ${out}`}</button>`;
 const input=`<section class="panel"><h2>${t.many?'Source files':'Source file'}</h2><input type="file" id="picker" accept="${t.accept.map(x=>'.'+x).join(',')}" ${t.many?'multiple':''} hidden>
 <button id="pick" class="drop">${ic('upload',28)}<strong>Choose ${t.many?'files':'a file'}</strong><small>or drop here · ${t.accept.map(s=>s.toUpperCase()).join(', ')} · 30 MB total</small></button>
 <div id="filelist" class="filelist"></div><div class="row"><button id="sample" class="soft">Try a sample</button><button id="clear" class="soft">Clear files</button></div>
 ${id==='unlock'?'<p class="hint">Sample password is Paperdesk1234</p>':''}</section>`;
 let notes=['docx2pdf','pptx2pdf','xlsx2pdf'].includes(id)?'<div class="notice">Check the preview for layout changes or missing objects. Word and Excel exports include a search layer for basic Latin text. Slide exports are image-only. For more complex layouts, try the desktop converter.</div>':'';
 if(t.group==='Spreadsheets'&&!edit)notes+='<div class="notice">Table exports use values from the first sheet. Recalculate formulas first. Keep the original for formulas and formatting.</div>';
 if(id==='video')notes=`<p class="hint">Use only links you have permission to download. The file host receives your request directly. No login or cookies are sent.</p>`
 if(id==='redact')notes+='<div class="notice warn">Redaction covers the entire matching text run. Images, scans and text split between runs can be missed. Verify all pages before sharing.</div>'; if(id==='lock')notes+='<div class="notice">Page copies can omit bookmarks, metadata and embedded files. Store your password safely.</div>';
 $('main').innerHTML=`<button class="back" id="back">${ic('back',17)} Back to ${group==='History'?'history':'tools'}</button><div class="worktitle">${chip(t)}<h1>${esc(t.title)}</h1>${star(t)}</div><p class="desc">${esc(t.details)}</p>
 <div class="workspace">${src?input:''}
 <section class="panel"><h2>${t.fields.length?'Settings':edit?'Editing':'Output'}</h2><div id="form" class="form">${t.fields.map(field).join('')||`<p class="hint">${edit?'Choose your document, then select a text item to change.':'A new '+out+' file will be created. The original stays intact.'}</p>`}${!edit?launch:''}</div>${notes}</section>
 ${id==='video'?`<section class="panel"><h2>Download your own uploads</h2><p class="hint">Social post links are not direct files. Choose a service or paste a post link to see its export instructions.</p>${platforms.map(([name,,href,tip])=>`<details class="service"><summary>${name}</summary><p>${tip}</p><a href="${href}" target="_blank" rel="noopener noreferrer">Open ${name} ↗</a></details>`).join('')}</section>`:!src?'<div class="notice">Edit the example values to get started. Your result appears below, ready to download.</div>':''}</div>
 <section id="editor" class="editor" hidden></section>${edit?`<div class="row">${launch}</div>`:''}<div id="status" role="status"></div><section id="out" class="output" hidden></section>`;
 $('main').insertAdjacentHTML('beforeend',guide(t,catalog,esc));translateUI();window.scrollTo(0,0)
 $('back').onclick=()=>{home(group,false);window.scrollTo(0,returnY)};
 if(src){
  const zone=$('pick');
  zone.onclick=()=>$('picker').click();
  $('picker').onchange=e=>{inputFiles([...e.target.files]);e.target.value=''};
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('hover')};
  zone.ondragleave=()=>zone.classList.remove('hover');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('hover');if(!working)inputFiles([...e.dataTransfer.files])};
  $('sample').onclick=async()=>{
   const v=version;busy(true,'Opening sample…');
   try{
    const set=await Promise.all(t.samples.map(async name=>{const res=await fetch('./samples/'+name);if(!res.ok)throw Error('Sample unavailable. Reload and try again.');return new File([await res.blob()],name)}));
    if(v!==version)return;
    busy(false);
    if(id==='unlock')$('f-password').value='Paperdesk1234';
    inputFiles(set,true,'sample')
   }catch(e){if(v===version){busy(false);err(e)}}
  };
  $('clear').onclick=()=>{if(!working)inputFiles([],true)};
 }
 $('form').oninput=()=>{resetResult();setStatus()};
 if(id==='video'){
  const input=$('f-url')
  input.placeholder='https://example.org/video.mp4'
  input.required=true
  input.oninput=()=>{
   let service
   try{service=videoSource(input.value).platform}catch{}
   document.querySelectorAll('.service').forEach((row,i)=>row.open=platforms[i]===service)
   $('run').disabled=!!service
  }
 }
 $('run').onclick=execute;
 busy(false);
 window.scrollTo(0,0)
}
function inputFiles(set,replace=false,action='input'){
 const t=current;
 if(set.some(f=>!f.size))return err(Error('This file is empty. Choose a file with content.'));
 if(!t.many&&set.length>1)return err(Error('Choose one file.'));
 if(set.some(f=>!t.accept.includes(f.name.split('.').pop().toLowerCase())))return err(Error('Unsupported file format.'));
 const incoming=t.many&&!replace?[...files,...set]:set;
 if(incoming.length>30||incoming.reduce((n,f)=>n+f.size,0)>30*1024**2)return err(Error('Use up to 30 files totaling 30 MB.'));
 if(set.length&&action)record(t.id,action)
 version++; files=incoming;edits={};editing=null;setStatus();resetResult();
 $('editor').hidden=true;
 $('filelist').innerHTML=files.map((f,i)=>`<div class="file"><span>${i+1}. ${esc(f.name)}</span><small>${fmt(f.size)}</small>${i>0?`<button class="iconbtn" data-up="${i}" aria-label="Move up">${ic('menu',16)}</button>`:''}<button class="iconbtn" data-remove="${i}" aria-label="Remove file">${ic('close',16)}</button></div>`).join('');

}
async function work(action='run',options={},set=files){
 return browserJob(current,set,options,action)
}
async function execute(){
 if(working)return;
 const t=current,v=version;
 if(t.accept.length&&!files.length)return err(Error('Choose a file or try a sample.'));
 if(t.editor&&!Object.keys(edits).length)return err(Error('Select a text item and make a change before exporting.'));
 const opts={edits};
 for(const f of t.fields){
  const x=$('f-'+f.name);
  if(!x.reportValidity())return;
  opts[f.name]=x.value
 }
 resetResult()
 const video=t.id==='video'
 busy(true,video?'Fetching video from the file host…':'Processing on this device…')
 let timer
 if(video){
  const controller=videoRequest=new AbortController()
  opts.signal=controller.signal
  timer=setTimeout(()=>controller.abort(),120000)
  $('cancelVideo').hidden=false
  $('cancelVideo').onclick=()=>controller.abort()
 }
 try{
  const f=await work('run',opts);if(v!==version)return;
  const ext=f.name.split('.').pop();
  resultUrl=URL.createObjectURL(f);record(t.id,'create')
  const old=files.reduce((n,x)=>n+x.size,0);
  const change=t.group==='Optimize'&&old?' · '+(old===f.size?'Size unchanged':Math.round(Math.abs(1-f.size/old)*100)+'% '+(old>f.size?'smaller':'larger')):'';
  const box=$('out');
  box.hidden=false;
  box.innerHTML=`<div class="row"><div><h2>Ready to download</h2><small>${f.name} · ${fmt(f.size)}${change}</small></div><div class="actions">${t.accept.includes(ext)&&!t.many&&t.id!=='unlock'?'<button id="reuse" class="secondary">Use result</button>':''}<a class="primary" download="${f.name}" href="${resultUrl}"> Download ${ext.toUpperCase()}</a></div></div><div id="preview"></div>`;
  box.querySelector('a[download]').onclick=()=>record(t.id,'download')
  if($('reuse'))$('reuse').onclick=()=>inputFiles([f],true,'reuse');
  if(['pdf','docx','pptx','xlsx'].includes(ext)&&t.id!=='lock'){
   const b=document.createElement('button');b.className='secondary';b.textContent='Edit in workshop';b.onclick=()=>openAny(f);box.querySelector('.actions').prepend(b)
  }
  if(ext==='html'){
   const frame=document.createElement('iframe')
   frame.title='Offline HTML preview'
   frame.setAttribute('sandbox','')
   frame.style.cssText='width:100%;height:440px;border:0;background:white'
   frame.src=resultUrl
   $('preview').append(frame)
  }else if(video){
   const player=document.createElement('video')
   player.controls=true;player.style.maxWidth='100%';player.src=resultUrl
   $('preview').append(player)
  }else if(['txt','md','csv','json'].includes(ext)){
   const pre=document.createElement('pre');pre.textContent=await f.slice(0,26000).text();if(v!==version)return;
   if(f.size>26000)pre.textContent+='\n… Download for the full result.';
   $('preview').append(pre)
  }else if(['jpg','png','webp','bmp'].includes(ext)){
   const im=new Image();im.src=resultUrl;im.alt='Output preview';$('preview').append(im)
  }else if(ext==='pdf'&&t.id!=='lock'&&f.size<=30*1024**2){
   async function show(i){
    const url=resultUrl;
    const view=$('preview');view.innerHTML='<p class="hint">Rendering preview…</p>';
    try{
     const data=await work('page',{page:i},[f]);
     if(v!==version||url!==resultUrl)return;
     view.innerHTML=`<div class="actions"><button id="oprev" class="iconbtn" aria-label="Previous result page" ${i?'':'disabled'}>Prev</button>Page ${i+1} of ${data.count}<button id="onext" class="iconbtn" aria-label="Next result page" ${i+1<data.count?'':'disabled'}>Next</button></div><img alt="Rendered result" src="data:image/png;base64,${data.image}">`;
     $('oprev').onclick=()=>show(i-1);$('onext').onclick=()=>show(i+1)
    }catch{view.textContent='Preview unavailable. Open the downloaded PDF to review it.'}
   }
   show(editing?.page||0)
  }
  box.scrollIntoView({block:'start',behavior:'smooth'})
 }catch(e){if(v===version){record(t.id,'failed');err(video&&opts.signal.aborted?Error('Download canceled or timed out.'):e)}}
 finally{
  clearTimeout(timer)
  if(v===version){
   if(video){$('cancelVideo').hidden=true;videoRequest=null}
   busy(false)
  }
 }
}

function showHelp(){
 $('info').innerHTML=`<h2>Paperdesk for the web</h2><p>Choose one of ${catalog.length} tools and try a sample, or select a file from this device. Download your result before leaving the tool.</p>
 <p>The website loads the tools over the internet. Your browser processes documents on this device. Direct video downloads contact the host of the link you enter. Keep the tab open until your file is ready. Favorites, theme and recent activity are saved in this browser. You can pause or clear activity under History.</p>
 <p>Use trusted files. Each job supports up to 30 files totaling 30 MB and up to 100 pages per PDF. Large jobs can exceed the memory on your device. Some edits may invalidate digital signatures.</p>
 <p>In the workshop, apply a change and keep editing the same file. Undo and Redo are available until you leave. Download a copy to keep changes. Complex Office formats may look different.</p>
 <p><a href="./assets/NOTICES.txt" target="_blank" rel="noopener">Open source notices</a></p>`;
 $('dialog').showModal()
}
async function init(){
 const res=await fetch('./catalog.json?v=238c5b09a971');
 const data=await res.json();catalog=data.tools;groups=data.groups;token=data.token;caps={};
 const date=new Date();catalog.find(t=>t.id==='plan').fields.find(f=>f.name==='date').value=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10);byId=Object.fromEntries(catalog.map(t=>[t.id,t]));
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
   if(!current&&group==='History'&&!$('search').value.trim())draw()
   else nav()
  }
 })
 $('menu').innerHTML=ic('menu',22);$('menu').onclick=()=>document.body.classList.add('menu-open');
 $('scrim').onclick=closeMenu;$('glass').innerHTML=ic('search',18);
 $('search').oninput=()=>home(group,false);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||document.body.classList.contains('working'))return;
  const a=b.dataset;
  if(a.forget!==undefined){log.remove(Number(a.forget));draw();return}
  if(a.nav){home(a.nav);return}
  if(a.open){openTool(a.open);return}
  if(a.sort){sort=a.sort;draw()}
  if(a.star){
   if(stars.has(a.star))stars.delete(a.star);else stars.add(a.star);
   storage.save([...stars]);record(a.star,stars.has(a.star)?'star':'unstar');nav();
   if(!current&&group==='Favorites')draw();
   else b.outerHTML=star(byId[a.star])
  }
  if(a.remove!==undefined)inputFiles(files.filter((_,i)=>i!==Number(a.remove)),true,null);
  if(a.up){const i=Number(a.up);[files[i-1],files[i]]=[files[i],files[i-1]];inputFiles(files,true,null)}

 });
 document.addEventListener('keydown',e=>{
  if(document.body.classList.contains('working'))return; if(e.key==='Escape')closeMenu();
  if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!$('dialog').open){e.preventDefault();$('search').focus()}
 });
 draw()
}
init().then(()=>{
 const params=new URLSearchParams(location.search)
 const id=params.get('tool')
 if(params.has('q')||params.has('all')){
  $('search').value=(params.get('q')||'').trim().slice(0,90)
  home('All tools',false)
  return
 }
 if(id&&Object.hasOwn(byId,id))openTool(id)
}).catch(()=>{$('main').textContent='Could not load the tools. Check your connection and reload.'});

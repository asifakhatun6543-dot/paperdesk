import {bounds,contains,shift,textHits,dateColor,renderedInk,editorDialog} from './markup.js?v=b5b218e8431b'
import {picture,signature} from './sign.js?v=ccc599ca85ec'
import {browserJob,readPDF,pageModel,pdfSurface,drawMarks,activeMarks,render,fontCSS} from './engine.js?v=566b1c15d2ad'
const $=id=>document.getElementById(id)
const S=(n,min,max)=>Math.max(min,Math.min(max,n))
const faces=['Arial','Times New Roman','Georgia','Courier New','Calibri','Verdana','Tahoma','Trebuchet MS','Helvetica','Cambria','Garamond','Segoe UI','Comic Sans MS','Noto Sans','Nirmala UI']
export function workshop({guide,translateUI,openTool,tool,tools,features,formatInfo,formatIcon,ic,esc,fmt,home,file,sample,paintTheme,record}){
 const urls=new Map()
 const root=document.createElement('div'),controller=new AbortController()
 root.className='workbench'
 document.body.append(root);document.body.classList.add('working')
 let state=null,revision=0,seq=0,saved=null,draft=null,selected=null,mode='select',picked=null,dateInk=null,color='#5c4cdd',viewToken=0,exportUrl=null
 const btn=(id,icon,text,title=text)=>`<button type="button" id="${id}" title="${esc(title)}" aria-label="${esc(title)}">${ic(icon,18)}${text?'<span>'+esc(text)+'</span>':''}</button>`
 const mainBar=()=>`<div class="bar"><span class="wbrand"><img src="./mark.svg" width="30" height="30" alt="">Paperdesk</span><i></i><div class="filename">${esc(state?.file.name||tool.title)}<small id="fileStatus">${state?fmt(state.file.size):'Open a file'}</small></div><div class="grow"></div>${state?btn('switch','folder','Open','Open another file')+btn('export','download','Download','Download edited file'):''}</div>`
 const backButton=()=>btn('leave','back','Back','Back to previous screen')
 function requestExit(next,back=false){
  if(state&&(back||draft||saved!==changes()))editorDialog(root,'leave',next)
  else next()
 }
 const editing=()=>mode==='select'||mode==='edit'
 function clear(){
  clearTimeout(renderTimer)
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
  root.innerHTML=mainBar()+`<section class="startdesk"><div class="entry-back">${backButton()}</div><h1>${esc(tool.title)}</h1>
  <div class="openpanel" id="wDrop">${ic('folder',39)}<h2>Open a ${tool.accept[0].toUpperCase()} file</h2><p>${esc(tool.details)}</p>
  <div class="heroactions"><button id="browse" class="primary">Choose a file</button><button id="example" class="secondary">Try a sample</button></div>
  <small>Processed on your device</small>
  <input type="file" accept=".${tool.editor}" id="loadfile" hidden></div><div role="status" id="wStatus"></div>${guide(tool,Object.values(tools),esc)}</section>`
  paintTheme()
  $('leave').onclick=()=>requestExit(close,true);translateUI()
  root.querySelectorAll('[data-open]').forEach(b=>b.onclick=e=>{e.stopPropagation();close();openTool(b.dataset.open)})
  $('browse').onclick=()=>$('loadfile').click()
  $('loadfile').onchange=e=>load(e.target.files[0])
  $('example').onclick=()=>load()
  $('wDrop').ondragover=e=>{e.preventDefault();$('wDrop').classList.add('over')}
  $('wDrop').ondragleave=()=>$('wDrop').classList.remove('over')
  $('wDrop').ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])load(e.dataTransfer.files[0])}
 }
 function info(s,bad=false){
  if(!$('wStatus'))return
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
   const kind=f.name.split('.').pop().toLowerCase(),t=features.map(k=>tools[k]).find(t=>t.editor===kind)
   if(t!==tool)throw Error("Choose a "+tool.editor.toUpperCase()+" file for this editor.")
   if(!t||!f.size)throw Error('Choose a nonempty PDF, DOCX, PPTX or XLSX.')
   tool=t
   const data=await browserJob(tool,[f],{page:0},'inspect')
   if(v!==seq)return
   saved={}
   state={file:f,kind,index:0,count:data.count||data.layouts?.length||1,data,models:new Map([[0,data]]),history:[saved],pos:0,zoom:1,busy:false}
   board();await paint(true);if(v===seq){record(tool.id,example?'sample':'file');thumbnails(state)}
  }catch(err){if(v===seq){record(tool.id,'failed');if(state){state=null;choose(tool.id,false)}info(/password|encrypted/i.test(err.message)?'Open a copy with its password removed first.':err.message,true)}}
 }
 function board(){
  const pdf=state.kind==='pdf',sheet=state.kind==='xlsx'
  root.innerHTML=mainBar()+`<div class="commands" aria-label="Editor tools">
  ${backButton()}<i></i>
  ${btn('undo','undo','','Undo')}${btn('redo','redo','','Redo')}<i></i>
  <div class="modes">${[['edit','edit',sheet?'Edit cell':'Edit text'],...(pdf?[['add','text','Add text']]:[]),['highlight','high','Highlight'],['pen','pen','Draw'],['erase','undo','Erase'],['image','image','Image'],['check','check','Check'],['cross','close','Cross'],['blank','rect','Blankout'],['sticky','text','Sticky'],['watermark','text','Watermark'],['date','history','Date'],['sign','pen','Sign ▾']].map(([id,icon,title])=>`<button data-mode="${id}">${ic(icon,17)}${title}</button>`).join('')}
  <select aria-label="Shape" id="shapePick"><option value="">Shape</option><option value="circle">Circle</option><option value="rect">Rectangle</option><option value="arrow">Arrow</option><option value="line">Line</option></select>
  <input type="file" accept="image/png,image/jpeg,image/webp" hidden id="addPic"></div>
  <input type="color" id="ink" aria-label="Drawing color" value="${color}">
  <div class="grow"></div>
  <div class="scale">${btn('zoomout','minus','','Zoom out')}<button id="zoom" title="Fit to view">100%</button>${btn('zoomin','add','','Zoom in')}${btn('fit','fit','','Fit to view')}</div>
  </div>
  <div class="studio ${pdf||state.kind==='pptx'?'paged':''}">
  ${pdf||state.kind==='pptx'?`<section class="rail"><h3>${pdf?'Pages':'Slides'} <small>${state.count}</small></h3><div id="thumbs">${Array.from({length:state.count},(_,j)=>`<button aria-label="Go to ${pdf?'page':'slide'} ${j+1}" data-page="${j}"><span class="mini" id="mini${j}"></span>${j+1}</button>`).join('')}</div></section>`:''}
  <div class="surface" id="surface"><div id="paper"></div></div>
  <section id="props" class="props"></section>
  </div>
  <div class="deskfoot"><div id="paging">${state.count>1?'<button id="earlier">Prev</button>':''}<span id="counter"></span>${state.count>1?'<button id="later">Next</button>':''}</div><div id="wStatus" role="status"></div><div class="grow"></div><span id="changed"></span></div>`
  paintTheme()
  const strip=root.querySelector('.commands')
  strip.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||strip.scrollWidth<=strip.clientWidth)return
   e.preventDefault();strip.scrollLeft+=e.deltaY*(e.deltaMode===1?20:1)
  },{passive:false})
  $('leave').onclick=()=>requestExit(close,true);$('switch').onclick=()=>requestExit(()=>choose())
  $('undo').onclick=()=>travel(-1);$('redo').onclick=()=>travel(1);$('export').onclick=download
  $('zoomout').onclick=()=>zoom(-.15);$('zoomin').onclick=()=>zoom(.15);$('zoom').onclick=$('fit').onclick=()=>zoom(0)
  $('ink').oninput=e=>{
   if(mode==='date'){
    dateInk=e.target.value
    const date=changes()[picked]
    if(date?.kind==='date'){commit({...changes(),[picked]:{...date,color:dateInk}});paint()}
   }
   else color=e.target.value
  }
  if($('earlier')){$('earlier').onclick=()=>move(state.index-1);$('later').onclick=()=>move(state.index+1)}
  translateUI()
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
   if(m==='watermark'||m==='sticky')return editorDialog(root,m,note=>{label=note;setMode(m)})
   setMode(m)
  })
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>move(+b.dataset.page))
  toolbar();inspector();info('Select text to edit it.')
 }
 const changes=()=>state.history[state.pos]
 function toolbar(){
  const s=state,n=Object.keys(changes()).length
  $('undo').disabled=!draft&&s.pos===0;$('redo').disabled=!!draft||s.pos===s.history.length-1
  $('zoom').textContent=Math.round(s.zoom*100)+'%'
  $('changed').textContent=n+' change'+(n===1?'':'s')
  $('fileStatus').textContent=draft?'Editing':saved===changes()?(n?'Downloaded':fmt(s.file.size)):'Changes applied'
  $('counter').textContent=s.kind==='xlsx'?'Sheet 1':s.kind==='docx'?'Document':(s.kind==='pdf'?'Page ':'Slide ')+(s.index+1)+' / '+s.count
  if($('earlier')){$('earlier').disabled=s.index===0;$('later').disabled=s.index===s.count-1}
  root.querySelectorAll('button[data-mode]').forEach(b=>{
   b.classList.toggle('active',b.dataset.mode===mode)
   b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  })
  root.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',+b.dataset.page===s.index))
  $('shapePick').value=['rect','arrow','line','circle'].includes(mode)?mode:''
  $('surface').dataset.mode=editing()?'edit':mode
  $('ink').disabled=mode==='blank'
 }
 async function thumbnails(s){
  if(s.kind==='pptx')s.data.layouts.forEach((l,i)=>{
   const thumb=$('mini'+i);thumb.style.background=l.bg||'white';thumb.textContent=s.data.items.filter(r=>+r.key.split('.')[0]===i).map(r=>r.text).join(' ').slice(0,85)
  })
  if(s.kind!=='pdf')return
  try{await readPDF(s.file,async d=>{
   for(let i=0;i<d.numPages;i++){
    if(s!==state)return
    const p=await d.getPage(i+1),c=await render(d,i+1,72*150/p.getViewport({scale:1}).width)
    if(s!==state)return
    if(!$('mini'+i).dataset.fresh)$('mini'+i).replaceChildren(c)
   }
  })}catch{}
 }
 function currentItem(k){return state.data.items.find(r=>r.key===k)||changes()[k]||(draft?.added&&draft.key===k?draft:null)}
 function editRecord(k){
  const r=currentItem(k)
  if(!r)return null
  return {...r,...changes()[k],...(k===selected?draft:null)}
 }
 function zoom(delta){if(!apply(false))return;state.zoom=delta?S(state.zoom+delta,.45,3):1;toolbar();paint()}
 let stamp,label
 function setMode(value){
  if(!apply(false))return
  mode=value;selected=null;picked=null
  if(mode==='highlight')color='#ffcc24'
  if(mode==='sign')color='#172845'
  if(mode==='pen')color='#5846df'
  if(mode==='date')dateInk=null
  $('ink').value=mode==='blank'?'#000000':mode==='date'?paperInk(0,0):color
  info(({select:'Select text or move an object.',date:'Click to match nearby text or choose a color.',edit:'Select text to edit it.',add:'Click on the page to add text.',pen:'Drag on the page to draw.',sign:'Click to place or drag to size your signature.',highlight:'Drag across text to highlight.',rect:'Drag on the page to make a rectangle.',erase:state.kind==='pdf'?'Click text or a mark to erase. Drag across text to remove entire text runs.':'Click an added mark to erase it.',blank:'Drag to cover. This is not secure redaction.'})[mode]||'Click to place or drag to size.')
  toolbar();inspector();paint()
 }
 async function move(index){
  if(index<0||index>=state.count||!apply(false))return
  selected=null;mode='select';picked=null
  const s=state,v=++revision;info('Opening page…')
  try{
   if(s.kind==='pdf'&&!s.models.has(index))s.models.set(index,await readPDF(s.file,d=>pageModel(d,index)))
   if(state!==s||revision!==v)return
   s.index=index;s.data=s.models.get(index)||s.data
   inspector();toolbar();await paint(true);info('Select text to edit it.')
   root.querySelector('[data-page="'+index+'"]')?.scrollIntoView({block:'nearest'})
  }catch(e){info(e.message,true)}
 }
 function commit(next){
  const s=state
  s.history.splice(s.pos+1);s.history.push(next);s.pos++
  if(s.history.length>101){s.history.shift();s.pos--}
  draft=null;toolbar();record(tool.id,'edit')
 }
 function apply(redraw=true){
  if(!draft)return true
  const e={...draft}
  if(state.kind==='xlsx'&&e.numeric&&(!e.text.trim()||!Number.isFinite(+e.text))){info('Enter a number or uncheck Save as number.',true);return false}
  if(e.added&&e.kind==='text'){
   const g=$('paper').querySelector('canvas').getContext('2d');g.font=fontCSS(e);e.w=g.measureText(e.text).width
  }
  if(state.kind==='pdf'&&((e.x!=null&&(e.x<0||e.x>=state.data.w))||(e.baseline!=null&&(e.baseline<1||e.baseline>state.data.h)))){info('Position the text within the page.',true);return false}
  if(e.size!==undefined&&!(+e.size>=1&&+e.size<=300)){info('Set the font size between 1 and 300.',true);return false}
  commit({...changes(),[selected]:e})
  if(redraw){inspector();paint();info('Applied. Select any item to edit again.')}
  return true
 }
 function travel(step){
  if(!state)return
  picked=null
  if(step<0&&draft){draft=null;info('Draft reverted.')}
  else{
   const pos=state.pos+step;if(pos<0||pos>=state.history.length)return
   state.pos=pos;draft=null;info(step<0?'Change undone.':'Change restored.')
  }
  record(tool.id,step<0?'undo':'redo')
  if(selected&&!currentItem(selected))selected=null
  toolbar();inspector();paint()
 }
 function select(k){
  if(!apply(false))return
  selected=k;picked=changes()[k]?.added?k:null;mode='edit';toolbar();inspector();paint()
  if($('content')&&!$('content').readOnly){$('content').focus({preventScroll:true});$('content').select()}
  info('Edit, then apply. Ctrl + Enter also works.')
 }
 function update(prop,value,inline=false){
  const r=editRecord(selected);if(!r)return
  draft={text:r.text,...changes()[selected],...draft,[prop]:value}
  if(state.kind==='xlsx'&&draft.numeric===undefined)draft.numeric=!!r.numeric
  if($('apply'))$('apply').disabled=false
  const item=$('paper').querySelector('.selected')
  if(inline)$('content').value=value
  if(item&&state.kind!=='pdf'&&!inline){
   item.textContent=draft.text||(item.isContentEditable?'':' ');styleText(item,{...r,...draft});if(state.kind==='xlsx')item.setAttribute('aria-label',selected+' '+draft.text)
  }
  toolbar()
  if(state.kind==='pdf')preview()
 }
 function inspector(){
  const target=$('props'),sheet=state.kind==='xlsx',pdf=state.kind==='pdf',r=selected&&editRecord(selected)
  if(!r){
   target.innerHTML=`<h3>${sheet?'Cell properties':'Properties'}</h3><div class="helper">${ic(mode==='sign'||mode==='pen'?'pen':mode==='highlight'?'high':mode==='rect'?'rect':'edit',24)}<strong>${editing()?(sheet?'Select a cell':'Select text'):mode==='add'?'Place text':'Draw on the page'}</strong><p>${editing()?'Click '+(sheet?'a cell':'the text')+' to edit. Apply changes as often as you like.':mode==='add'?'Click anywhere on the page, then type your text.':mode==='erase'?(pdf?'Tap selectable text or an annotation to erase it.':'Tap an annotation to remove it.'):mode==='blank'?'Visual cover only. Underlying data may remain.':'Click to place or drag to size. Use Undo to remove it.'}</p></div><p class="note">${esc(tool.details)}</p><p class="note">Download a copy before leaving. Marks are visual overlays. Review Office placement after export.</p>`
   return
  }
  const fontOptions=[...new Set(['',r.font,...faces].filter(x=>x!=null))]
  target.innerHTML=`<div class="propHead"><h3>${sheet?esc(r.key):'Edit text'}</h3>${btn('unselect','close','','Deselect')}</div>
   <label class="field">${r.readonly?'Formula':'Content'}<textarea id="content" rows="3" ${r.readonly?'readonly':''}>${esc(r.text)}</textarea></label>
   ${r.readonly?'<p class="note">Formula cells are read-only.</p>':sheet?`<label class="number"><input type="checkbox" id="numeric" ${r.numeric?'checked':''}> Save as number</label>`:`
   <label class="field">Font<select id="font">${fontOptions.map(x=>`<option value="${esc(x)}" ${x===(r.font||'')?'selected':''}>${esc(x||'Inherit')}</option>`).join('')}</select></label>
   <div class="wrow"><label class="field">Size (pt)<input type="number" min="1" max="300" step=".1" id="size" value="${esc(r.size||'')}" placeholder="Auto"></label><label class="field">Color<input id="wColor" type="color" value="${esc(r.color||'#24273a')}"></label></div>
   <div class="wrow weights">${['bold','italic'].map(name=>`<button id="${name}" aria-pressed="${!!r[name]}" class="${r[name]?'active':''}">${name==='bold'?'<b>Bold</b>':'<em>Italic</em>'}</button>`).join('')}</div>
   ${pdf?`<div class="wrow"><label class="field">Left<input type="number" id="left" step="1" value="${Math.round(r.x)}"></label><label class="field">Baseline<input type="number" id="base" step="1" value="${Math.round(r.baseline)}"></label></div>`:''}`}
   ${r.readonly?'':`<button class="primary" id="apply" ${draft?'':'disabled'}>${ic('check',18)} Apply changes</button><button class="reset" id="resetText">${r.added?'Delete text':'Restore original'}</button>`}
   <p class="note">${pdf?'Review the exported layout. Edited pages are flattened with a basic Latin search layer.':'Changes stay in this tab until you download a copy.'}</p>`
  $('unselect').onclick=()=>{if(apply(false)){selected=null;inspector();paint()}}
  if(r.readonly)return
  $('content').oninput=e=>{if(pdf)e.target.value=e.target.value.replace(/\n/g,' ');update('text',e.target.value)}
  $('apply').onclick=()=>apply()
  $('resetText').onclick=()=>{
   const next={...changes()};delete next[selected]
   if(changes()[selected])commit(next)
   draft=null;if(r.added)selected=picked=null;toolbar();inspector();paint();info(r.added?'Text removed.':'Original restored.')
  }
  if(sheet){$('numeric').onchange=e=>update('numeric',e.target.checked);return}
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
  if(r.bold!=null)node.style.fontWeight=r.bold?'bold':'normal'
  if(r.italic!=null)node.style.fontStyle=r.italic?'italic':'normal'
 }
 function textNode(key){
  const inline=state.kind==='docx'||state.kind==='pptx'
  const r=editRecord(key),b=document.createElement(inline?'span':'button')
  b.textContent=r.text||(inline?'':' ')
  b.className='piece'+(selected===key?' selected':'')+(changes()[key]?' revised':'')
  b.title=r.readonly?'Read-only formula':'Edit text';styleText(b,r)
  if(!inline){b.onclick=()=>select(key);return b}
  if(!editing())return b
  b.contentEditable='plaintext-only'
  b.setAttribute('role','textbox');b.setAttribute('aria-label','Edit '+(r.text||'empty text').slice(0,80))
  const activate=()=>{
   if(selected===key)return
   if(!apply(false))return
   clearHandles()
   $('paper').querySelector('.piece.selected')?.classList.remove('selected')
   selected=key;b.classList.add('selected')
   toolbar();inspector();info('Type directly, then press Enter or Apply changes.')
  }
  b.onfocus=activate
  b.oninput=()=>{activate();if(selected===key)update('text',b.innerText.replace(/\r?\n$/,''),true)}
  b.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();apply()}
  }
  return b
 }
 function officePaper(s,paper){
  function imageNode(src){
   if(!urls.has(src))urls.set(src,URL.createObjectURL(src))
   const img=document.createElement('img');img.alt='Embedded picture';img.src=urls.get(src);img.draggable=false;return img
  }
  const groups={}
  for(const r of s.data.items){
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
   for(const k of groups[n]||[])p.append(textNode(k))
   if(!p.firstChild)p.append(document.createElement('br'))
   return p
  }
  if(s.kind==='docx'){
   for(const part of s.data.layout||[]){
    if(part.image){const img=imageNode(part.image);if(part.overlay)img.className='priorMark';else img.style.width=part.width+'px';img.style.maxWidth='100%';paper.append(img);continue}
    if(part.table){
     const table=document.createElement('table')
     for(const row of part.table){const tr=table.insertRow();for(const cell of row){let td=tr.insertCell();for(const j of cell)td.append(paragraph(j))}}
     paper.append(table)
    }else paper.append(paragraph(part.i,part))
   }
  }else if(s.kind==='xlsx'){
   const rows=new Map(),cols=new Map()
   function index(col){return [...col].reduce((v,l)=>v*26+l.charCodeAt(0)-64,0)}
   for(const r of s.data.items){
    const [,c,n]=r.key.match(/^([A-Z]+)(\d+)$/)
    if(!rows.has(n))rows.set(n,{})
    rows.get(n)[c]=r;cols.set(c,index(c))
   }
   const headers=[...cols.keys()].sort((a,b)=>cols.get(a)-cols.get(b))
   if(headers.length*rows.size>40000)throw Error('The worksheet preview is too large.')
   const table=document.createElement('table'),tr=table.insertRow()
   for(let c of [' ',...headers])tr.insertCell().textContent=c
   for(let [n,row] of rows){
    const tr=table.insertRow();tr.insertCell().textContent=n
    for(let c of headers){let cell=tr.insertCell();if(row[c]){const b=textNode(row[c].key);b.title=c+n;b.setAttribute('aria-label',c+n+' '+editRecord(row[c].key).text);cell.append(b)}}
   }
   paper.append(table)
   for(const img of s.data.overlays||[]){const im=imageNode(img);im.className='priorMark';paper.append(im)}
   return
  }else{
   const layout=s.data.layouts[s.index]
   paper.style.background=layout.bg||'#fff'
   $('mini'+s.index).textContent=s.data.items.filter(r=>+r.key.split('.')[0]===s.index).map(r=>editRecord(r.key).text).join(' ').slice(0,85)
   for(const pic of layout.pictures){
    const im=imageNode(pic.image);Object.assign(im.style,{position:'absolute',left:pic.x+'px',top:pic.y+'px',width:pic.w+'px',height:pic.h+'px'})
    if(pic.overlay)im.className='priorMark'
    paper.append(im)
   }
   for(const sh of layout.shapes){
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
  if(!Object.keys(groups).length)info('No editable text found here. Try another page.',true)
 }


 let renderTimer
 function preview(){
  clearTimeout(renderTimer);renderTimer=setTimeout(()=>{if(state)paint()},110)
 }
 async function paint(reset=false){
  clearTimeout(renderTimer)
  const s=state,v=++viewToken,box=$('surface'),paper=$('paper'),model=s.data
  const pdf=s.kind==='pdf',ppt=s.kind==='pptx',sheet=s.kind==='xlsx'
  const W=pdf?model.w:ppt?model.layouts[s.index].w:612,H=pdf?model.h:ppt?model.layouts[s.index].h:792
  const scale=s.zoom*(sheet?1:Math.min(2.4,(box.clientWidth-(window.innerWidth<650?26:65))/W,ppt?(box.clientHeight-72)/H:Infinity))
  const az=Math.max(.12,scale)
  const redraw=()=>{
   paper.replaceChildren();paper.className='page-'+s.kind;paper.removeAttribute('style')
   Object.assign(paper.style,{width:sheet?'max-content':W+'px',minHeight:sheet?'0':H+'px',zoom:az})
   if(reset){box.scrollTop=0;box.scrollLeft=0}
  }
  if(!pdf){
   redraw();officePaper(s,paper)
   const w=paper.offsetWidth,h=paper.offsetHeight
   if(!w||!h||w*h>16000000||Math.max(w,h)>16000){info('Document too large for annotations.',true);return}
   const c=document.createElement('canvas');c.className='overlay';c.width=w;c.height=h;paper.append(c)
   const marks=Object.values(changes()).filter(m=>m.added&&m.page===s.index)
   bind(c,w,h,marks,()=>c.getContext('2d').clearRect(0,0,w,h));drawMarks(c.getContext('2d'),marks);return
  }
  try{
   const values=draft?{...changes(),[selected]:draft}:changes()
   const code=s.index+'_'+model.items.filter(r=>values[r.key]).map(r=>r.key).join(',')
   if(s.cache?.code!==code){
    const base=await readPDF(s.file,d=>pdfSurface(d,model,values,Math.min(2.25,Math.sqrt(14000000/(W*H)))))
    if(s!==state||v!==viewToken)return
    s.cache={code,base}
   }
   if(v!==viewToken)return
   redraw()
   const bg=s.cache.base
   const c=document.createElement('canvas');c.width=bg.width;c.height=bg.height;paper.append(c)
   const g=c.getContext('2d');g.drawImage(bg,0,0);g.scale(c.width/W,c.height/H)
   const marks=activeMarks(model,values).map(m=>{
    if(m.kind!=='text')return m
    g.font=fontCSS(m)
    return {...m,w:g.measureText(m.text).width}
   })
   drawMarks(g,marks)
   const thumb=$('mini'+s.index)
   if(thumb&&!draft){
    const tiny=document.createElement('canvas');tiny.width=165;tiny.height=Math.ceil(165*H/W)
    tiny.getContext('2d').drawImage(c,0,0,tiny.width,tiny.height);thumb.replaceChildren(tiny);thumb.dataset.fresh='yes'
   }
   if(editing()){
    const candidates=model.items.filter(r=>!values[r.key]?.removed)
    for(const r of candidates){
     const a=editRecord(r.key)||r
     let b=document.createElement('button')
     b.className='pdfHit'+(selected===a.key?' selected':'')+(values[r.key]?' revised':'')
     b.title=b.ariaLabel=a.text||'Edit empty text'
     b.setAttribute('aria-label',b.title)
     g.font=fontCSS(a)
     Object.assign(b.style,{left:(a.x-1)+'px',top:(a.baseline-a.size*.97)+'px',width:Math.max(9,(values[r.key]?g.measureText(a.text).width:r.w)+3)+'px',height:(a.size*1.23)+'px'})
     b.onclick=()=>select(a.key)
     paper.append(b)
    }
   }
   bind(c,W,H,marks,()=>g.drawImage(bg,0,0,W,H))
  }catch(e){if(state===s)info(e.message,true)}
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
   const scale=paper.offsetWidth/box.width
   bg=hex(getComputedStyle(paper).backgroundColor.match(/\d+/g))
   for(const node of paper.querySelectorAll('.piece')){
    const r=node.getBoundingClientRect()
    items.push({x:(r.left-box.left)*scale,y:(r.top-box.top)*scale,w:r.width*scale,h:r.height*scale,color:hex(getComputedStyle(node).color.match(/\d+/g))})
   }
  }
  return dateColor(items,x,y,bg,sample)
 }
 function bind(c,W,H,marks,reset){
  const g=c.getContext('2d'),s=state,paper=$('paper')
  const zoom=c.getBoundingClientRect().width/W
  const redraw=items=>{reset();drawMarks(g,items)}
  const pos=e=>{
   const box=c.getBoundingClientRect()
   return [S((e.clientX-box.left)*W/box.width,0,W),S((e.clientY-box.top)*H/box.height,0,H)]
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
    action('Edit '+m.kind,'✎',()=>editorDialog(root,m.kind,value=>save({...m,label:value}),m.label))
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
     else if(m.kind==='text')select(m.key)
    }
    b.onpointercancel=()=>paint()
   }
  }
  paper.onpointerdown=e=>{if(!e.target.closest('.markTarget,.markActions'))clearHandles()}
  if(mode!=='erase')for(const m of marks){
   // Explicit text editing must reach text below highlights and other overlays.
   if(m.added&&(mode!=='edit'||m.kind==='text'))targetFor(m)
  }
  c.onpointerdown=e=>{
   if(s!==state||editing()||e.button!==0||!e.isPrimary)return
   const [x,y]=pos(e),id=s.index+'.add.'+(++revision)
   if(mode==='add'){
    if(!apply(false))return
    selected=picked=id;draft={key:id,added:true,kind:'text',page:s.index,text:'New text',x,baseline:Math.max(1,y),font:'Arial',color:'#1b2539',size:16}
    toolbar();inspector();paint();$('content').focus();$('content').select();return
   }
   c.setPointerCapture(e.pointerId)
   c.onpointercancel=()=>{c.onpointermove=c.onpointerup=null;paint()}
   if(mode==='erase'){
    const hit=[...marks].reverse().find(m=>m.added&&contains(m,x,y,3/zoom))
    if(hit)return removeMark(hit.key)
    if(s.kind!=='pdf')return info('Click an added mark to erase it.')
    const items=s.data.items.filter(t=>!changes()[t.key]?.removed).map(t=>{
     const r={...t,...changes()[t.key]}
     if(changes()[t.key]){g.font=fontCSS(r);r.w=g.measureText(r.text).width}
     return r
    })
    c.onpointermove=ev=>{
     const [X,Y]=pos(ev);redraw(marks)
     g.save();g.fillStyle='#eb445533';g.fillRect(x,y,X-x,Y-y)
     for(const r of textHits(items,x,y,X,Y)){
      const b=bounds(r);g.fillRect(b.x,b.y,b.w,b.h)
     }
     g.restore()
    }
    c.onpointerup=ev=>{
     const hits=textHits(items,x,y,...pos(ev))
     c.onpointermove=c.onpointerup=null
     if(!hits.length){redraw(marks);return info('No selectable text here. Scans and pictures need a visual cover.')}
     const next={...changes()}
     for(const r of hits)next[r.key]={removed:true,text:''}
     commit(next);paint();info('Text erased. Use Undo to restore.')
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
 async function download(){
  if(state.busy||!apply())return
  const s=state,at=changes()
  s.busy=true;$('export').disabled=true;info('Preparing your download…')
  try{
   const f=Object.keys(at).length?await browserJob(tool,[s.file],{edits:at}):s.file
   if(s!==state)return
   const a=document.createElement('a')
   if(exportUrl)URL.revokeObjectURL(exportUrl)
   exportUrl=URL.createObjectURL(f);a.href=exportUrl
   a.download=s.file.name.replace(/\.[^.]+$/,'')+'-edited.'+s.kind
   root.append(a);a.click();a.remove();record(tool.id,'download');saved=at;toolbar();info('Download ready. Keep editing here.')
  }catch(e){if(s===state)info(e.message,true)}
  finally{if(s===state){s.busy=false;$('export').disabled=false}}
 }
 window.addEventListener('keydown',e=>{
  if(!state||document.querySelector('dialog[open]'))return
  const ctrl=e.metaKey||e.ctrlKey
  if(ctrl&&e.key==='Enter'){e.preventDefault();apply()}
  if(ctrl&&e.key.toLowerCase()==='s'){e.preventDefault();download()}
  if((e.key==='Delete'||e.key==='Backspace')&&picked&&!e.target.isContentEditable&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){
   e.preventDefault();removeMark(picked);return
  }
  if(ctrl&&e.key.toLowerCase()==='z'&&(!draft||e.target.tagName!=='TEXTAREA'&&!e.target.isContentEditable)){e.preventDefault();travel(e.shiftKey?1:-1)}
  if(ctrl&&e.key.toLowerCase()==='y'){e.preventDefault();travel(1)}
  if(e.key==='Escape'){selected=null;draft=null;setMode('select')}
 },{signal:controller.signal})
 let resizeTimer
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(state&&!document.activeElement?.isContentEditable)paint()},140)},{signal:controller.signal})
 window.addEventListener('beforeunload',e=>{if(state&&(draft||changes()!==saved)){e.preventDefault();e.returnValue=''}},{signal:controller.signal})
 choose()
 if(file||sample)load(file)
}


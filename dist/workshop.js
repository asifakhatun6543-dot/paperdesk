import {browserJob,readPDF,pageModel,pdfSurface,drawMarks,activeMarks,render,fontCSS} from './engine.js?v=fff95ec48064'
const $=id=>document.getElementById(id)
const S=(n,min,max)=>Math.max(min,Math.min(max,n))
const faces=['Arial','Times New Roman','Georgia','Courier New','Calibri','Verdana','Tahoma','Trebuchet MS','Helvetica','Cambria','Garamond','Segoe UI','Comic Sans MS','Noto Sans','Nirmala UI']
export function workshop({tool,tools,features,formatInfo,formatIcon,ic,esc,fmt,home,file,sample,paintTheme,record}){
 const urls=new Map()
 const root=document.createElement('div'),controller=new AbortController()
 root.className='workbench'
 document.body.append(root);document.body.classList.add('working')
 let state=null,revision=0,seq=0,saved=null,draft=null,selected=null,mode='edit',color='#5c4cdd',viewToken=0,exportUrl=null
 const btn=(id,icon,text,title=text)=>`<button type="button" id="${id}" title="${esc(title)}" aria-label="${esc(title)}">${ic(icon,18)}${text?'<span>'+esc(text)+'</span>':''}</button>`
 const mainBar=()=>`<div class="bar">${btn('leave','back','Back','Back to previous screen')}<span class="wbrand"><img src="./mark.svg" width="30" height="30" alt="">Paperdesk</span><i></i><div class="filename">${esc(state?.file.name||'Workshop')}<small id="fileStatus">${state?fmt(state.file.size):'Choose an editor'}</small></div><div class="grow"></div><button class="theme" type="button" aria-label="Change theme"></button>${state?btn('switch','folder','Open','Open another file')+btn('export','download','Download','Download edited file'):btn('cancel','close','Close')}</div>`
 function discard(){
  if(!state||(!draft&&saved===state.history[state.pos]))return true
  return confirm('Leave without downloading the latest changes? Your original file stays unchanged.')
 }
 function clear(){
  for(const url of urls.values())URL.revokeObjectURL(url);urls.clear()
  viewToken++;seq++;revision++;state=null;draft=null;selected=null;mode='edit'
  if(exportUrl)URL.revokeObjectURL(exportUrl)
  exportUrl=null
 }
 function close(){
  if(!discard())return
  clear();controller.abort();root.remove();document.body.classList.remove('working');home()
 }
 function choose(id=tool.id,logOpen=true){
  if(!discard())return
  clear();tool=tools[id]
  if(logOpen)record(tool.id,'open')
  root.innerHTML=mainBar()+`<section class="startdesk"><h1>Document workshop</h1><p>Choose a format or drop a file to open its editor.</p>
  <div class="formats">${features.map((k,i)=>`<button data-format="${k}" class="${tool.id===k?'active':''}">${formatIcon(i)}${formatInfo[i][1]}</button>`).join('')}</div>
  <div class="openpanel" id="wDrop">${ic('folder',39)}<h2>Open a ${tool.accept[0].toUpperCase()} file</h2><p>${esc(tool.details)}</p>
  <div class="heroactions"><button id="browse" class="primary">Choose a file</button><button id="example" class="secondary">Try a sample</button></div>
  <small>Up to 30 MB · Processed on your device</small>
  <input type="file" accept=".pdf,.docx,.xlsx,.pptx" id="loadfile" hidden></div><div role="status" id="wStatus"></div></section>`
  paintTheme()
  $('leave').onclick=$('cancel').onclick=close
  root.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>choose(b.dataset.format))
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
   if(!t||!f.size||f.size>30*1024**2)throw Error('Choose a nonempty PDF, DOCX, PPTX or XLSX under 30 MB.')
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
  root.innerHTML=mainBar()+`<div class="commands">
  ${btn('undo','undo','','Undo')}${btn('redo','redo','','Redo')}<i></i>
  <div class="modes">${[['edit','edit',sheet?'Edit cell':'Edit text'],...(pdf?[['add','text','Add text'],['highlight','high','Highlight'],['pen','pen','Draw'],['sign','pen','Sign'],['rect','rect','Box']]:[])].map(([id,icon,title])=>`<button data-mode="${id}">${ic(icon,17)}${title}</button>`).join('')}</div>
  ${pdf?'<input type="color" id="ink" aria-label="Drawing color" title="Drawing color" value="'+color+'">':''}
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
  $('leave').onclick=close;$('switch').onclick=()=>choose()
  $('undo').onclick=()=>travel(-1);$('redo').onclick=()=>travel(1);$('export').onclick=download
  $('zoomout').onclick=()=>zoom(-.15);$('zoomin').onclick=()=>zoom(.15);$('zoom').onclick=$('fit').onclick=()=>zoom(0)
  if($('ink'))$('ink').oninput=e=>{color=e.target.value}
  if($('earlier')){$('earlier').onclick=()=>move(state.index-1);$('later').onclick=()=>move(state.index+1)}
  root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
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
  root.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode))
  root.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',+b.dataset.page===s.index))
  $('surface').dataset.mode=mode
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
 function setMode(value){
  if(!apply(false))return
  mode=value;selected=null
  if(mode==='highlight')color='#ffcc24'
  if(mode==='sign')color='#172845'
  if(mode==='pen')color='#5846df'
  if($('ink'))$('ink').value=color
  info(({edit:'Select text to edit it.',add:'Click on the page to add text.',pen:'Drag on the page to draw.',sign:'Draw your signature on the page.',highlight:'Drag across text to highlight.',rect:'Drag on the page to make a box.'})[mode])
  toolbar();inspector();paint()
 }
 async function move(index){
  if(index<0||index>=state.count||!apply(false))return
  selected=null;mode='edit'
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
  if(state.kind==='pdf'&&((e.x!=null&&(e.x<0||e.x>=state.data.w))||(e.baseline!=null&&(e.baseline<1||e.baseline>state.data.h)))){info('Position the text within the page.',true);return false}
  if(e.size!==undefined&&!(+e.size>=1&&+e.size<=300)){info('Set the font size between 1 and 300.',true);return false}
  commit({...changes(),[selected]:e})
  if(redraw){inspector();paint();info('Applied. Select any item to edit again.')}
  return true
 }
 function travel(step){
  if(!state)return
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
  selected=k;mode='edit';toolbar();inspector();paint()
  if($('content')&&!$('content').readOnly){$('content').focus({preventScroll:true});$('content').select()}
  info('Edit, then apply. Ctrl + Enter also works.')
 }
 function update(prop,value){
  const r=editRecord(selected);if(!r)return
  draft={text:r.text,...changes()[selected],...draft,[prop]:value}
  if(state.kind==='xlsx'&&draft.numeric===undefined)draft.numeric=!!r.numeric
  if($('apply'))$('apply').disabled=false
  const item=$('paper').querySelector('.selected')
  if(item&&state.kind!=='pdf'){
   item.textContent=draft.text||' ';styleText(item,{...r,...draft});if(state.kind==='xlsx')item.setAttribute('aria-label',selected+' '+draft.text)
  }
  toolbar()
  if(state.kind==='pdf')preview()
 }
 function inspector(){
  const target=$('props'),sheet=state.kind==='xlsx',pdf=state.kind==='pdf',r=selected&&editRecord(selected)
  if(!r){
   target.innerHTML=`<h3>${sheet?'Cell properties':'Properties'}</h3><div class="helper">${ic(mode==='sign'||mode==='pen'?'pen':mode==='highlight'?'high':mode==='rect'?'rect':'edit',24)}<strong>${mode==='edit'?(sheet?'Select a cell':'Select text'):mode==='add'?'Place text':'Draw on the page'}</strong><p>${mode==='edit'?'Click '+(sheet?'a cell':'the text')+' to edit. Apply changes as often as you like.':mode==='add'?'Click anywhere on the page, then type your text.':'Drag to create a mark. Use Undo to remove it.'}</p></div><p class="note">${esc(tool.details)}</p><p class="note">Download a copy before leaving this workshop.</p>`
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
   draft=null;if(r.added)selected=null;toolbar();inspector();paint();info('Original restored.')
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
 function textNode(key,tag='button'){
  const r=editRecord(key),b=document.createElement(tag)
  b.textContent=r.text||' ';b.className='piece'+(selected===key?' selected':'')+(changes()[key]?' revised':'')
  b.onclick=()=>select(key);b.title=r.readonly?'Read-only formula':'Edit text';styleText(b,r)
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
    if(part.image){const img=imageNode(part.image);img.style.width=part.width+'px';img.style.maxWidth='100%';paper.append(img);continue}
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
   paper.append(table);return
  }else{
   const layout=s.data.layouts[s.index]
   paper.style.background=layout.bg||'#fff'
   $('mini'+s.index).textContent=s.data.items.filter(r=>+r.key.split('.')[0]===s.index).map(r=>editRecord(r.key).text).join(' ').slice(0,85)
   for(const pic of layout.pictures){
    const im=imageNode(pic.image);Object.assign(im.style,{position:'absolute',left:pic.x+'px',top:pic.y+'px',width:pic.w+'px',height:pic.h+'px'})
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
  const s=state,v=++viewToken,box=$('surface'),paper=$('paper'),model=s.data
  const pdf=s.kind==='pdf',ppt=s.kind==='pptx',sheet=s.kind==='xlsx'
  const W=pdf?model.w:ppt?model.layouts[s.index].w:612,H=pdf?model.h:ppt?model.layouts[s.index].h:792
  const scale=s.zoom*(sheet?1:Math.min(1.45,(box.clientWidth-(window.innerWidth<650?26:65))/W,ppt?(box.clientHeight-72)/H:Infinity))
  const az=Math.max(.12,scale)
  const redraw=()=>{
   paper.replaceChildren();paper.className='page-'+s.kind;paper.removeAttribute('style')
   Object.assign(paper.style,{width:sheet?'max-content':W+'px',minHeight:sheet?'0':H+'px',zoom:az})
   if(reset){box.scrollTop=0;box.scrollLeft=0}
  }
  if(!pdf){redraw();officePaper(s,paper);return}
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
   const marks=activeMarks(model,values);drawMarks(g,marks)
   const thumb=$('mini'+s.index)
   if(thumb&&!draft){
    const tiny=document.createElement('canvas');tiny.width=165;tiny.height=Math.ceil(165*H/W)
    tiny.getContext('2d').drawImage(c,0,0,tiny.width,tiny.height);thumb.replaceChildren(tiny);thumb.dataset.fresh='yes'
   }
   if(mode==='edit'){
    const candidates=[...model.items,...marks.filter(r=>r.added&&r.kind==='text')]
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
   c.onpointerdown=e=>{
    if(mode==='edit'||e.button!==0)return
    const box=c.getBoundingClientRect(),pos=ev=>[S((ev.clientX-box.left)*W/box.width,0,W),S((ev.clientY-box.top)*H/box.height,0,H)]
    const [x,y]=pos(e),id=s.index+'.add.'+(++revision)
    if(mode==='add'){
     selected=id;draft={key:id,added:true,kind:'text',page:s.index,text:'New text',x,baseline:y,font:'Arial',color:'#1b2539',size:16}
     mode='edit';toolbar();inspector();paint();$('content').focus();$('content').select()
     return
    }
    c.setPointerCapture(e.pointerId)
    const mark={added:true,page:s.index,key:id,kind:mode==='sign'?'pen':mode,x,y,w:0,h:0,color,points:[[x,y]],thick:mode==='sign'?1.6:2.4}
    c.onpointermove=ev=>{
     const [X,Y]=pos(ev)
     if(mark.kind==='pen')mark.points.push([X,Y])
     else Object.assign(mark,{x:Math.min(x,X),y:Math.min(y,Y),w:Math.abs(X-x),h:Math.abs(Y-y)})
     g.drawImage(bg,0,0,W,H);drawMarks(g,[...marks,mark])
    }
    c.onpointerup=ev=>{
     c.onpointermove(ev);c.onpointermove=null;c.onpointerup=null
     if(mark.kind==='pen'||mark.w>1&&mark.h>1){commit({...changes(),[id]:mark});info('Applied. Use Undo to remove the last mark.')}
     paint()
    }
    c.onpointercancel=()=>{c.onpointermove=null;paint()}
   }
  }catch(e){if(state===s)info(e.message,true)}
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
  if(!state)return
  const ctrl=e.metaKey||e.ctrlKey
  if(ctrl&&e.key==='Enter'){e.preventDefault();apply()}
  if(ctrl&&e.key.toLowerCase()==='s'){e.preventDefault();download()}
  if(ctrl&&e.key.toLowerCase()==='z'&&(!draft||e.target.tagName!=='TEXTAREA')){e.preventDefault();travel(e.shiftKey?1:-1)}
  if(ctrl&&e.key.toLowerCase()==='y'){e.preventDefault();travel(1)}
  if(e.key==='Escape'){selected=null;draft=null;setMode('edit')}
 },{signal:controller.signal})
 let resizeTimer
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(state)paint()},140)},{signal:controller.signal})
 window.addEventListener('beforeunload',e=>{if(state&&(draft||changes()!==saved)){e.preventDefault();e.returnValue=''}},{signal:controller.signal})
 choose()
 if(file||sample)load(file)
}


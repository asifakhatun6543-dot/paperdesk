// Catalog and browser preferences. History is an allowlist of event codes, never user files.
import {topics} from './search-topics.js?v=d916a3b3c83c'
const popular=['merge','compress','docx2pdf','pdfdoc','split','imgpdf','scanpdf','pdfppt','pptx2pdf','lock','qrcode','jsonformat','ocr','pdfhtml','htmlpdf','rotate','pdfxls','xlsx2pdf','redact','imgsize','newdoc','newppt','count','plan','attendance','average','minutes']
export const features=['pdfedit','docedit','pptedit','sheetedit']
export const viewers=['pdfview','docxview','pptview','xlsxview']

const searchIndex=new WeakMap()
const ranks=new Map(popular.map((id,i)=>[id,i]))
function searchable(t){
 if(!searchIndex.has(t))searchIndex.set(t,[t.title,t.group,...t.accept,t.out,t.details,...(topics[t.id]?.keywords||[])].join(' ').toLowerCase())
 return searchIndex.get(t)
}
export function visibleTools(catalog,group,query,sort,stars){
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean)
 const home=group==='Home'&&!words.length
 const items=catalog.filter(t=>{
  if(words.length){
   const text=searchable(t)
   return words.every(word=>text.includes(word))
  }
  if(home)return !features.includes(t.id)
  if(group==='All tools')return true
  if(group==='Favorites')return stars.has(t.id)
  return t.group===group
 })
 const rank=t=>ranks.get(t.id)??1000
 items.sort((a,b)=>!home&&sort==='A–Z'?a.title.localeCompare(b.title):rank(a)-rank(b))
 return home?items.slice(0,12):items
}

export const eventLabels={
 open:'Opened tool',sample:'Opened sample',file:'Opened file',input:'Added files',
 create:'Created output',download:'Requested download',edit:'Applied edit',undo:'Undid change',
 redo:'Redid change',star:'Added to favorites',unstar:'Removed from favorites',
 failed:'Processing failed',reuse:'Reused result'
}
const key='paperdeskHistoryV1'
export const limit=200
export function createActivityLog(toolIds,store){
 const valid=e=>e&&toolIds.has(e.tool)&&typeof e.action==="string"&&Object.hasOwn(eventLabels,e.action)&&
  Number.isSafeInteger(e.time)&&e.time>0&&e.time<8640000000000000
 let saved=true,events=[],paused=false
 function read(){
  try{
   const data=JSON.parse(store.getItem(key)||'{}')
   events=Array.isArray(data?.events)?data.events.filter(valid).slice(0,limit).map(({tool,action,time})=>({tool,action,time})):[]
   paused=data?.paused===true
  }catch{saved=false}
 }
 read()
 function save(){
  try{store.setItem(key,JSON.stringify({events,paused})); saved=true}
  catch{saved=false}
 }
 return {
  get events(){return events},get saved(){return saved},get paused(){return paused},
  record(tool,action){
   const entry={tool,action,time:Date.now()}
   if(paused||!valid(entry))return
   events.unshift(entry)
   if(events.length>limit)events.length=limit
   save()
  },
  clear(){
   // The snapshot lives in memory only while the Undo action is available.
   let removed=events
   events=[]
   save()
   return ()=>{
    if(!removed)return
    events=events.concat(removed).slice(0,limit)
    removed=null
    save()
   }
  },
  remove(index){events.splice(index,1);save()},
  pause(value){paused=!!value;save()},
  sync(name){if(name===key||name===null){read();return true}return false}
 }
}

export function displayHistory(log,tools,chip,ic,esc){
 const {events,paused,saved}=log
 const today=new Date(),yesterday=new Date()
 yesterday.setDate(today.getDate()-1)
 const date=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'long',year:'numeric'})
 const clock=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'})
 let lastDay=''
 const rows=events.map((entry,i)=>{
  const t=tools[entry.tool],when=new Date(entry.time),day=when.toDateString()
  const label=day===today.toDateString()?'Today':day===yesterday.toDateString()?'Yesterday':date.format(when)
  const heading=lastDay===day?'':`<h2 class="day">${label}</h2>`
  lastDay=day
  return `${heading}<article class="event">
   <button class="reopen" data-open="${t.id}" title="Open ${esc(t.title)}">
    ${chip(t)}<span><strong>${esc(t.title)}</strong><small>${eventLabels[entry.action]}</small></span>
    <time datetime="${when.toISOString()}">${clock.format(when)}</time>${ic('arrow',17)}
   </button>
   <button class="iconbtn" data-forget="${i}" aria-label="Remove ${esc(t.title)} entry" title="Remove entry">${ic('close',16)}</button>
  </article>`
 }).join('')
 return `<section class="intro history-top">
  <div><h1>History</h1><p>${paused?'Recording paused. ':''}Your last ${limit} actions on this browser. File names and contents stay out of history.</p></div>
  <div class="actions"><button class="secondary" id="pauseLog">${ic(paused?'play':'pause',17)}${paused?'Resume':'Pause'} history</button>
  <button class="secondary" id="clearLog" aria-haspopup="dialog" ${!events.length?'disabled':''}>${ic('delete',17)}Clear history</button></div>
 </section>
 ${saved?'':'<p role="status" class="notice warn">Browser storage is unavailable. Changes to history may not persist.</p>'}
 <section class="timeline">${rows||`<div class="zero">${ic('history',38)}<h2>No recent activity</h2><p>${paused?'Resume history to track your next action.':'Open a tool and your activity will appear here.'}</p><button class="primary" data-nav="All tools">Browse all tools</button></div>`}</section>`
}

// Format converters outside the two conversion categories (Office, media,
// image and developer tools). Editing and inspection remain manual saves.
const otherConverters=new Set([
 'doctables','pptnotes','pptword','csvxls','xlscsv','jsonxls','tojson','imgformat','towav',
 'jsoncsv','csvjson','jsonlines','base64','entities','timestamp','radix','colorcode','caseconvert',
 'hextext','filedata','fancy-to-plain-text','image-to-ascii','csv-to-tsv','tsv-to-csv',
 'csv-to-sql','json-to-typescript','json-to-sql','px-to-rem','stereo-to-mono','batch-convert',
 'image-to-ico','code-to-image','markdown-to-html','html-to-markdown','yaml-json','json-yaml',
 'toml-to-json','svg-to-png','ip-range-to-cidr','video-to-gif','svg-to-jsx','pptphoto','docpic',
 'salary-calculator','base32-encoder','photo-to-sketch'
])
export function autoDownload(t){
 return t.group==='Convert'||t.group==='Conversions'||t.id.endsWith('-converter')||otherConverters.has(t.id)
}

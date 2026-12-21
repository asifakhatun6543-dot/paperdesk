import {BrowserVideoSource} from './uvd.js?v=f1a9104c2d50'
import {videoSource} from './webfiles.js?v=166f2b96d7dc'
import {canRecord,mediaOutput} from './media.js?v=7369c7ef57e3'

// Discard old desktop pairing fragments without making a loopback request.
if(/^#helper=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
const source=new BrowserVideoSource()
function element(tag,text,style){
 const el=document.createElement(tag)
 if(text)el.textContent=text
 if(style)el.className=style
 return el
}
function grid(){
 const table=element('table',null,'videoGrid')
 const head=table.createTHead().insertRow()
 for(const text of ['Quality','Format','Action'])head.append(element('th',text))
 table.createTBody()
 return table
}
function row(table,title,detail,format,action,best=false){
 const tr=table.tBodies[0].insertRow(),quality=tr.insertCell()
 quality.append(element('strong',title))
 if(best)quality.append(element('span','Best','videoBest'))
 action.setAttribute('aria-label','Download '+title+' '+format.toUpperCase())
 if(detail)quality.append(element('small',detail))
 tr.insertCell().textContent=format.toUpperCase()
 tr.insertCell().append(action)
}
function choice(table,status,signal,record,make){
 const button=element('button','Download ↓','videoSave')
 button.type='button'
 button.onclick=async()=>{
  if(signal.aborted||!button.isConnected)return
  const controller=new AbortController(),stop=()=>controller.abort()
  const cancel=element('button','Cancel','secondary')
  cancel.type='button'
  cancel.onclick=stop
  signal.addEventListener('abort',stop,{once:true})
  const label=element('span','Preparing your file… ')
  status.replaceChildren(label,cancel)
  const disable=state=>table.querySelectorAll('button').forEach(b=>b.disabled=state)
  disable(true)
  try{
   const file=await make(controller.signal,n=>label.textContent='Preparing · '+n+'% ')
   if(controller.signal.aborted||!button.isConnected)throw Error()
   const url=URL.createObjectURL(file)
   const a=element('a','Download again ↓')
   a.href=url
   a.download=file.name
   status.replaceChildren(a)
   a.click()
   record()
   const release=()=>{URL.revokeObjectURL(url);a.remove()}
   signal.addEventListener('abort',release,{once:true})
   setTimeout(release,120000)
  }catch(e){
   status.textContent=controller.signal.aborted?'Download cancelled.':e.message||'This download is unavailable.'
  }finally{
   signal.removeEventListener('abort',stop)
   disable(false)
  }
 }
 return button
}

export async function checkVideo(value,box,signal,record){
 const {platform}=videoSource(value)
 let info
 try{info=await source.extract(value,signal)}
 catch(error){
  if(signal.aborted||!platform)throw error
  throw Error('This '+platform[0]+' link is unavailable in the browser. Try a direct MP4 or WebM URL.')
 }
 if(signal.aborted||!box.isConnected)return
 if(info?.file)return info.file
 if(info){
  const table=grid(),status=element('div',null,'videoMessage')
  status.setAttribute('role','status')
  const ranked=info.formats.length===1||info.formats.every(f=>f.height>0)||info.formats.every(f=>f.bandwidth>0&&!f.height)
  for(const [index,item] of info.formats.entries()){
   const {resolution,bandwidth,ext,format_id,url}=item
   const detail=bandwidth?Math.round(bandwidth/1000)+' kbps':url.hostname
   row(table,resolution,detail,ext==='hls'?'HLS':ext,choice(table,status,signal,record,async(s,progress)=>{
    const file=await source.download(info,format_id,s,progress)
    return new File([file],'pdfwithlove-'+resolution+'.'+file.name.split('.').pop(),{type:file.type})
   }),index===0&&ranked)
  }
  box.replaceChildren(element('h2','Choose a download'),element('p',info.title,'hint'),table,status)
 }
 box.hidden=false
 box.scrollIntoView({block:'nearest'})
}
export function directOptions(box,player,file,signal,record){
 const link=box.querySelector('a[download]')
 const table=grid(),status=element('div',null,'videoMessage')
 status.setAttribute('role','status')
 link.className='videoSave'
 link.textContent='Download ↓'
 row(table,'Original','Original file',file.name.split('.').pop(),link,true)
 const note=element('p','','hint')
 box.querySelector('#preview').before(table,status,note)
 player.onloadedmetadata=()=>{
  if(!box.isConnected||signal.aborted||!player.videoHeight)return
  const height=player.videoHeight
  table.querySelector('strong').textContent=height+'p'
  link.setAttribute('aria-label','Download '+height+'p original')
  if(!canRecord())return
  const sizes=[2160,1440,1080,720,540,480,360,240,144].filter(h=>h<height)
  if(sizes.length)note.textContent='Smaller copies are created on this device in real time. Keep this tab visible until your download starts.'
  for(const h of sizes)row(table,h+'p','Smaller copy','WebM',choice(table,status,signal,record,async(s,progress)=>{
   player.pause()
   const blob=await mediaOutput('scalevideo',{height:h,signal:s,progress},file)
   return new File([blob],'pdfwithlove-'+h+'p.webm',{type:'video/webm'})
  }))
 }
}

import {BrowserVideoSource} from './uvd.js?v=5c654e299813'
import {videoSource} from './webfiles.js?v=02d5f7253284'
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
function row(table,title,detail,format,action){
 const tr=table.tBodies[0].insertRow(),quality=tr.insertCell()
 quality.append(element('strong',title))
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
  const [name,,href,tip]=platform
  const link=element('a','Open '+name+' export ↗','primary')
  link.href=href;link.target='_blank';link.rel='noopener noreferrer'
  const pick=element('button','Choose a saved video','secondary')
  pick.type='button';pick.onclick=()=>document.getElementById('videoFile').click()
  const actions=element('div',null,'qualities')
  actions.append(link,pick)
  box.replaceChildren(element('h2',name+' video'),element('p','Your browser could not read downloadable qualities from this link. '+tip+' Choose the saved file here to make a smaller copy.','hint'),actions)
 }
 if(signal.aborted||!box.isConnected)return
 if(info?.file)return info.file
 if(info){
  const table=grid(),status=element('div',null,'videoMessage')
  status.setAttribute('role','status')
  for(const item of info.formats){
   const {resolution,bandwidth,ext,format_id,url}=item
   const detail=bandwidth?Math.round(bandwidth/1000)+' kbps':url.hostname
   row(table,resolution,detail,ext==='hls'?'HLS':ext,choice(table,status,signal,record,async(s,progress)=>{
    const file=await source.download(info,format_id,s,progress)
    return new File([file],'pdfwithlove-'+resolution+'.'+file.name.split('.').pop(),{type:file.type})
   }))
  }
  box.replaceChildren(element('h2',info.title),element('p','Choose a quality listed by the source. Keep this tab open while your file downloads.','hint'),table,status)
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
 row(table,'Original','No conversion',file.name.split('.').pop(),link)
 const note=element('p','','hint')
 box.querySelector('#preview').before(table,status,note)
 player.onloadedmetadata=()=>{
  if(!box.isConnected||signal.aborted||!player.videoHeight)return
  const height=player.videoHeight
  table.querySelector('strong').textContent=height+'p'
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

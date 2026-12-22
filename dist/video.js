import {extractPost,getFile,getCover} from './social-video.js?v=8ea52e876770'
import {BrowserVideoSource} from './uvd.js?v=2c2f9b006789'
import {videoSource} from './webfiles.js?v=07ab914e60a2'
import {localVideoTask} from './video-wasm.js?v=676a6db6a977'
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

function videoStyles(){
 if(document.getElementById('videoStyles'))return
 const link=element('link')
 link.id='videoStyles'
 link.rel='stylesheet'
 link.href=new URL('./video.css?v=f9b447113aaa',import.meta.url).href
 document.head.append(link)
}
async function socialPicker(platform,value,box,signal,record,notice){
 videoStyles()
 const pending=element('div',null,'clipWaiting')
 pending.setAttribute('aria-hidden','true')
 pending.append(element('div'),element('div'),element('div'))
 box.replaceChildren(pending)
 box.hidden=false
 notice?.('Looking for video and audio formats…')
 const slow=setTimeout(()=>{if(!signal.aborted)notice?.('The video service is starting up. This can take a minute…')},8000)
 let info
 try{
  info=await extractPost(value,signal)
 }catch(e){
  if(pending.isConnected){box.hidden=true;pending.remove()}
  throw e
 }finally{clearTimeout(slow)}
 if(signal.aborted||!pending.isConnected)return
 const head=element('div',null,'clipInfo'),caption=element('div')
 const seconds=info.duration
 const duration=seconds?[...(seconds>=3600?[Math.floor(seconds/3600)]:[]),Math.floor(seconds/60)%60,seconds%60].map((n,i)=>i?String(n).padStart(2,'0'):n).join(':'):''
 caption.append(element('small',[platform[0],duration].filter(Boolean).join(' · ')),element('h2',info.title))
 head.append(caption)
 if(info.thumbnail){
  getCover(info.thumbnail,signal).then(blob=>{
   if(signal.aborted||!head.isConnected)return
   const url=URL.createObjectURL(blob),img=element('img'),link=element('a','Save thumbnail ↓','clipCover')
   signal.addEventListener('abort',()=>URL.revokeObjectURL(url),{once:true})
   img.alt=''
   img.onerror=()=>{img.remove();link.remove();URL.revokeObjectURL(url)}
   img.src=url
   head.prepend(img)
   link.href=url
   link.download='thumbnail.'+blob.type.slice(6).replace('jpeg','jpg')
   caption.append(link)
  }).catch(()=>{}) // A missing preview must not block a download.
 }
 const tabs=element('div',null,'clipTabs'),pane=element('div'),status=element('div',null,'videoMessage')
 status.setAttribute('role','status')
 const actions=element('div')
 actions.append(tabs,pane)
 const modes=['video','audio'].filter(mode=>info[mode].length)
 function render(mode){
  for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode))
  const table=grid()
  table.setAttribute('aria-label',mode==='audio'?'Audio downloads':'Video downloads')
  if(mode==='audio')table.tHead.rows[0].cells[0].textContent='Audio'
  for(const [i,item] of info[mode].entries()){
   const detail=[item.silent?'Video only':item.tracks.length===2?'With audio':item.convert?'Convert on device':'',
    item.fps>30?item.fps+' fps':'',item.size?(item.size/1048576).toFixed(1)+' MB':''].filter(Boolean).join(' · ')
   const action=choice(actions,status,signal,record,(s,progress)=>getFile(info,item,s,progress))
   row(table,item.convert?'Convert':item.label,detail,item.ext,action,i===0&&!item.convert)
  }
  pane.replaceChildren(table)
  if(info[mode].some(x=>x.convert||x.tracks.length===2))pane.append(element('p','Merging and MP3 conversion use your device. Keep this tab open.','hint'))
 }
 for(const mode of modes){
  const tab=element('button',mode==='video'?'Video':'Audio')
  tab.type='button'
  tab.dataset.mode=mode
  tab.onclick=()=>render(mode)
  tabs.append(tab)
 }
 if(modes.length)render(modes[0])
 else actions.append(element('p',platform[0]+' provided a preview only. No downloadable audio or video was available. You can still choose a saved file above.','hint'))
 box.replaceChildren(head,actions,status)
 box.scrollIntoView({block:'nearest'})
}

export async function checkVideo(value,box,signal,record,notice){
 const {platform}=videoSource(value)
 if(platform)return socialPicker(platform,value,box,signal,record,notice)
 const info=await source.extract(value,signal,notice)
 if(signal.aborted||!box.isConnected)return
 if(info?.file)return info.file
 if(info){
  const table=grid(),status=element('div',null,'videoMessage')
  status.setAttribute('role','status')
  const ranked=info.formats.length===1||info.formats.every(f=>f.height>0)||info.formats.every(f=>f.bandwidth>0&&!f.height)
  for(const [index,item] of info.formats.entries()){
   const {resolution,bandwidth,ext,format_id,url}=item
   const detail=item.filesize?(item.filesize/1048576).toFixed(1)+' MB':bandwidth?Math.round(bandwidth/1000)+' kbps':url.hostname
   row(table,resolution,detail,ext==='hls'?'HLS':ext,choice(table,status,signal,record,async(s,progress)=>{
    const file=await source.download(info,format_id,s,progress)
    return new File([file],'pdfwithlove-'+resolution+'.'+file.name.split('.').pop(),{type:file.type})
   }),index===0&&ranked)
  }
  box.replaceChildren(element('h2','Choose a download'),element('p',info.title,'hint'),table,status)
  if(info.formats.some(f=>f.tracks?.length===2))box.append(element('p','Audio and video are joined on your device. The first use loads a 32 MB converter.','hint'))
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
  const native=canRecord()
  const sizes=[2160,1440,1080,720,540,480,360,240,144].filter(h=>h<height)
  const webm=file.name.endsWith('.webm')
  if(!sizes.length&&!webm)return
  const more=element('div',null,'videoCopies')
  const title=element('strong','Create a copy')
  more.append(title)
  const picker=element('select')
  picker.setAttribute('aria-label','Format for copies')
  for(const format of [...(native&&sizes.length?['WebM']:[]),'MP4'])picker.add(new Option(format,format.toLowerCase()))
  more.append(picker)
  table.before(more)
  function render(){
   const mp4=picker.value==='mp4'
   while(table.tBodies[0].rows.length>1)table.tBodies[0].deleteRow(1)
   note.textContent=mp4?'MP4 copies are made on this device. The first use loads a 32 MB converter. Keep this tab open.':'WebM copies are recorded on this device in real time. Keep this tab visible.'
   for(const h of mp4&&webm?[height,...sizes]:sizes){
    const ext=picker.value
    row(table,h+'p',h===height?'Converted copy':'Smaller copy',ext,choice(table,status,signal,record,async(s,progress)=>{
     player.pause()
     picker.disabled=true
     try{
      const blob=mp4?await localVideoTask({operation:'mp4',files:[file],ext,height:h},s,progress):
       await mediaOutput('scalevideo',{height:h,signal:s,progress},file)
      return new File([blob],'pdfwithlove-'+h+'p.'+ext,{type:'video/'+ext})
     }finally{picker.disabled=false}
    }))
   }
  }
  picker.onchange=render
  render()
 }
}

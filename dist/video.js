import {publicPostURL} from './webfiles.js?v=cbd92af54f9f'
import {canRecord,mediaOutput} from './media.js?v=7369c7ef57e3'

// Set to the exact HTTPS origin of the deployed media service.
const videoOrigin='https://pdfwithlove-video.onrender.com'
// The helper chooses a new port and secret for each run. Keep the secret in
// this tab's memory only. Never send it to a non-loopback address.
const pair=location.hash.match(/^#helper=(\d{4,5})\.([\w-]{43})$/)
if(pair)history.replaceState(null,'',location.pathname+location.search)
const paired=pair&&location.origin==='https://pdfwithlove.in'&&+pair[1]>=1024&&+pair[1]<=65535
export const online=!!videoOrigin&&!paired
export const hasVideoService=online||!!paired
export const instructions=`<details id="helperSetup" class="helperPanel">
 <summary>${paired?'Desktop session · yt-dlp':'Connect yt-dlp on desktop'}</summary>
 <p>For your own or authorized public videos on YouTube, Instagram and Facebook. No private, age-restricted, live or protected videos.</p>
 <ol><li>Install Python 3.10+ and run <code>python -m pip install -U "yt-dlp[default]"</code></li>
 <li>Install FFmpeg for separate sound and video, and Deno for YouTube.</li>
 <li><a href="${new URL('./video_helper.py?v=b73597962886',import.meta.url)}" download="video_helper.py">Download video_helper.py ↓</a> then run <code>python video_helper.py</code> in its folder.</li>
 <li>Paste the link in the new tab. Choose a quality to save in <b>Downloads/PDFWITHLOVE</b>. If pairing is blocked, use the local link printed in the terminal.</li></ol>
 <p>Keep the terminal open. Never share your session links. Stop with Ctrl+C. Use the platform export on mobile if a video is unavailable.</p>
</details>`
async function request(url,format,signal){
 const setup=document.querySelector('#helperSetup')
 if(!paired&&online){
  const response=await fetch(videoOrigin+'/video',{method:'POST',signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',body:JSON.stringify({url:publicPostURL(url),format})})
  if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'The video service is unavailable. Try again later.')
  if(!format){
   const result=await response.json()
   if(!Array.isArray(result.formats)||!result.formats.length)throw Error('No downloadable quality is available for this post.')
   return result
  }
  const blob=await response.blob()
  if(!blob.size||!['video/mp4','video/webm'].includes(blob.type))throw Error('Video unavailable.')
  return {blob}
 }
 try{
  const r=await fetch('http://127.0.0.1:'+pair[1]+'/video',{method:'POST',signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
   headers:{'Content-Type':'application/json','X-PWL':pair[2]},body:JSON.stringify({url,format})})
  const data=await r.json()
  if(!r.ok)throw Error(data.error||'Restart the desktop helper.')
  return data
 }catch(e){
  if(e instanceof TypeError){setup.open=true;throw Error('Helper unavailable. Open the local link in the helper terminal or restart it.')}
  throw e
 }
}
function option(list,label,fn){
 const btn=document.createElement('button')
 btn.className='secondary';btn.textContent=label
 btn.onclick=async()=>{
  const message=list.nextElementSibling
  list.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{await fn(message)}catch(e){message.textContent=e.message}
  finally{list.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 list.append(btn)
}
export async function socialOptions(url,box,signal,record,platform){
 let info,reason=''
 if(hasVideoService){
  try{info=await request(url,undefined,signal)}
  catch(error){
   if(signal.aborted||paired)throw error
   reason=error instanceof TypeError?'Could not connect to the video service. Please retry in a moment.':error.message
  }
 }
 if(signal.aborted||!box.isConnected)return
 if(!info){
  const [name,,href,tip]=platform
  box.innerHTML='<h2></h2><p class="hint"></p><div class="qualities"><a class="primary" target="_blank" rel="noopener noreferrer"></a><button class="secondary" type="button">Choose a saved video</button></div>'
  box.querySelector('h2').textContent='Save your '+name+' video'
  box.querySelector('p').textContent=(reason||'Online quality selection is unavailable for this link.')+' '+tip+' Then choose the saved file here to make a smaller copy.'
  const exportLink=box.querySelector('a')
  exportLink.href=href
  exportLink.textContent='Open '+name+' export ↗'
  box.querySelector('button').onclick=()=>document.getElementById('videoFile').click()
  box.hidden=false
  box.scrollIntoView({block:'nearest'})
  return
 }
 const {title,formats}=info
 box.innerHTML='<h2></h2><p class="hint">Choose a quality to save on this device.</p><div class="qualities"></div><small role="status"></small>'
 box.querySelector('h2').textContent=title
 for(const item of formats)option(box.querySelector('.qualities'),item.label,async message=>{
  const download=new AbortController()
  const cancel=document.createElement('button')
  cancel.type='button'
  cancel.className='secondary'
  cancel.textContent='Cancel'
  cancel.onclick=()=>download.abort()
  message.replaceChildren('Preparing '+item.label+'… ',cancel)
  const stop=()=>download.abort()
  signal.addEventListener('abort',stop,{once:true})
  const deadline=setTimeout(stop,240000)
  let response
  try{response=await request(url,item.id,download.signal)}
  catch(error){
   if(download.signal.aborted)throw Error('Download cancelled or timed out.')
   throw error
  }finally{
   clearTimeout(deadline)
   signal.removeEventListener('abort',stop)
  }
  if(signal.aborted||!box.isConnected)return
  if(response.blob){
   const save=document.createElement('a')
   save.href=URL.createObjectURL(response.blob)
   save.download='pdfwithlove-'+item.label.split(' ')[0]+'.'+response.blob.type.split('/')[1]
   save.textContent='Download '+item.label+' ↓'
   message.replaceChildren(save)
   save.click();record()
   setTimeout(()=>{URL.revokeObjectURL(save.href);save.remove()},120000)
  }
  if(response.saved){message.textContent='Saved to Downloads/PDFWITHLOVE.';record()}
 })
 box.hidden=false
 box.scrollIntoView({block:'nearest'})
}
export function directOptions(box,player,file,signal,record){
 const link=box.querySelector('a[download]')
 const label=link.textContent.trim()
 link.textContent=label+' · Original'
 player.onloadedmetadata=()=>{
  if(!box.isConnected||!player.videoHeight)return
  link.textContent=label+' · '+player.videoHeight+'p original'
  const sizes=[1080,720,480,360,240,144].filter(h=>h<player.videoHeight)
  if(!sizes.length||!canRecord())return
  const holder=document.createElement('section')
  holder.innerHTML='<p class="hint">Smaller WebM copies · Created on this device in real time. Keep this tab visible.</p><div class="qualities"></div><small role="status"></small>'
  player.before(holder)
  for(const height of sizes)option(holder.querySelector('div'),height+'p ↓',async msg=>{
   player.pause()
   const blob=await mediaOutput('scalevideo',{height,signal,progress:n=>msg.textContent='Creating '+height+'p · '+n+'%'},file)
   if(signal.aborted)return
   const a=document.createElement('a')
   a.download='video-'+height+'p.webm'
   a.href=URL.createObjectURL(blob)
   a.textContent='Save '+height+'p WebM ↓'
   msg.replaceChildren(a)
   a.click();record()
   setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},120000)
  })
 }
}

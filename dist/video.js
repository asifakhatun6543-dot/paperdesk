import {canRecord,mediaOutput} from './media.js?v=7369c7ef57e3'

// The helper chooses a new port and secret for each run. Keep the secret in
// this tab's memory only. Never send it to a non-loopback address.
const pair=location.hash.match(/^#helper=(\d{4,5})\.([\w-]{43})$/)
if(pair)history.replaceState(null,'',location.pathname+location.search)
const paired=pair&&location.origin==='https://pdfwithlove.in'&&+pair[1]>=1024&&+pair[1]<=65535
export const instructions=`<details id="helperSetup" class="helperPanel">
 <summary>${paired?'Desktop session · yt-dlp':'Connect yt-dlp on desktop'}</summary>
 <p>For your own or authorized public videos on YouTube, Instagram and Facebook. No private, age-restricted, live or protected videos.</p>
 <ol><li>Install Python 3.10+ and run <code>python -m pip install -U "yt-dlp[default]"</code></li>
 <li>Install FFmpeg for separate sound and video, and Deno for YouTube.</li>
 <li><a href="${new URL('./video_helper.py?v=b630b34d111e',import.meta.url)}" download="video_helper.py">Download video_helper.py ↓</a> then run <code>python video_helper.py</code> in its folder.</li>
 <li>Paste the link in the new tab. Choose a quality to save in <b>Downloads/PDFWITHLOVE</b>. If pairing is blocked, use the local link printed in the terminal.</li></ol>
 <p>Keep the terminal open. Never share your session links. Stop with Ctrl+C. On mobile, use the official export options.</p>
</details>`
async function request(url,format,signal){
 const setup=document.querySelector('#helperSetup')
 if(!paired){
  setup.open=true
  throw Error('This is a social post. Connect the desktop helper for available qualities, or use the official export options.')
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
export async function socialOptions(url,box,signal,record){
 const {title,formats}=await request(url,undefined,signal)
 if(signal.aborted||!box.isConnected)return
 box.innerHTML='<h2></h2><p class="hint">Choose a quality to save on this computer.</p><div class="qualities"></div><small role="status"></small>'
 box.querySelector('h2').textContent=title
 for(const item of formats)option(box.querySelector('.qualities'),item.label,async message=>{
  message.textContent='Downloading with yt-dlp…'
  const response=await request(url,item.id)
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

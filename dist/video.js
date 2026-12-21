import {publicPostURL} from './webfiles.js?v=cbd92af54f9f'
import {canRecord,mediaOutput} from './media.js?v=7369c7ef57e3'

// Set to the exact HTTPS origin of the deployed media service.
const videoOrigin='https://pdfwithlove-video.onrender.com'
// The helper chooses a fresh secret for each run. Keep the secret in
// this tab's memory only. Never send it to a non-loopback address.
const pair=location.hash.match(/^#helper=(\d{4,5})\.([\w-]{43})$/)
if(pair)history.replaceState(null,'',location.pathname+location.search)
const paired=pair&&location.origin==='https://pdfwithlove.in'&&+pair[1]>=1024&&+pair[1]<=65535
const modeParam=new URLSearchParams(location.search).get('mode')
export let online=!!videoOrigin&&!paired&&modeParam!=='local'
export let hasVideoService=online||!!paired
const zip=new URL('./PDFWITHLOVE-Local-Windows.zip?v=ac2762bb5ab3',import.meta.url)
const paths={online:'M6 19a5 5 0 0 1-1-9.9 7 7 0 0 1 13.6 1.1A4.5 4.5 0 0 1 18 19Z M12 10v6m-3-3 3 3 3-3',local:'M3 4h18v13H3z M8 21h8m-4-4v4'}
export function videoModes(){
 return `<div class="videoModes" role="group" aria-label="Download mode">
 ${['online','local'].map((mode,i)=>`<button type="button" data-mode="${mode}" aria-pressed="${i?!online:online}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[mode]}"/></svg>${i?'Local':'Online'}</button>`).join('')}</div>
 <div class="videoInfo" aria-live="polite">
 <p id="onlineInfo" ${online?'':'hidden'}>Render checks public links and prepares your download. Up to 15 minutes and 128 MiB. The first check may take a minute.</p>
 <div id="localInfo" ${online?'hidden':''}><p>${paired?'This tab uses your desktop helper. Keep its window open.':'Social links need a paired desktop helper.'} Your link stays off Render.</p>
 <details class="helperPanel" id="helperSetup" ${paired?'':'open'}><summary>Universal Video Downloader · Windows</summary>
 <a class="localZip" href="${zip}" download="PDFWITHLOVE-Local-Windows.zip">Download Windows helper ↓</a>
 <ol><li>Install <a href="https://www.python.org/downloads/windows/" target="_blank" rel="noopener noreferrer">Python 3.12 (64-bit)</a>. Extract the ZIP.</li>
 <li>Run <b>Start.cmd</b>. The first launch installs dependencies. Some YouTube links also need <a href="https://deno.com/" target="_blank" rel="noopener noreferrer">Deno</a>. Keep the window open.</li>
 <li>Use the new PDFWITHLOVE tab. Allow the local connection if prompted, paste a link and choose a quality.</li></ol>
 <p>Find your video in <b>Downloads/PDFWITHLOVE</b>. To reconnect, open <b>http://127.0.0.1:8765/</b> on that PC. Keep your pairing link private. Press Ctrl+C to stop.</p>
 <a href="${new URL('./video_helper.py?v=fc582fc71de6',import.meta.url)}" download="video_helper.py">Standalone Python helper ↓</a>
 </details></div></div>`
}
export function selectVideoMode(mode){
 online=mode==='online'&&!!videoOrigin
 hasVideoService=online||!!paired
}
export function mountVideoModes(input){
 const buttons=document.querySelectorAll('.videoModes button')
 for(const button of buttons)button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return
  selectVideoMode(button.dataset.mode)
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
  document.getElementById('onlineInfo').hidden=!online
  document.getElementById('localInfo').hidden=online
  const next=new URL(location.href)
  next.searchParams.set('mode',button.dataset.mode)
  history.replaceState(history.state,'',next)
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
}
async function request(url,format,signal){
 const setup=document.querySelector('#helperSetup')
 if(online){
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
 if(!paired)throw Error('Start the desktop helper to use Local mode.')
 try{
  const r=await fetch('http://127.0.0.1:'+pair[1]+'/video',{method:'POST',signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
   headers:{'Content-Type':'application/json','X-PWL':pair[2]},body:JSON.stringify({url:publicPostURL(url),format})})
  const data=await r.json()
  if(!r.ok)throw Error(data.error||'Restart the desktop helper.')
  return data
 }catch(e){
  if(e instanceof TypeError){if(setup)setup.open=true;throw Error('Helper unavailable. Open the local link in the helper terminal or restart it.')}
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
 if(!hasVideoService){
  const setup=document.querySelector('#helperSetup')
  if(setup){setup.open=true;setup.scrollIntoView({block:'nearest'})}
  throw Error('Run Start.cmd and use the new Local tab to check this link.')
 }
 let info,reason=''
 try{info=await request(url,undefined,signal)}
 catch(error){
  if(signal.aborted||!online)throw error
  reason=error instanceof TypeError?'Could not connect to the video service. Please retry in a moment.':error.message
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
  if(signal.aborted||!box.isConnected)return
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

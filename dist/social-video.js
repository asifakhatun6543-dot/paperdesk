// Only supported public post links reach this service. No desktop queue or history.
import {publicPostURL} from './webfiles.js?v=07ab914e60a2'
import {localVideoTask} from './video-wasm.js?v=676a6db6a977'
const service='https://serverless-ou3r.onrender.com/pwl/'
async function post(path,data,signal){
 let r
 try{
  r=await fetch(service+path,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'},
   credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal})
 }catch(e){
  if(signal.aborted)throw e
  throw Error('The video service could not be reached. Please retry in a moment.')
 }
 if(!r.ok){
  await r.body?.cancel()
  if(r.status===400)throw Error('Use the full public post URL. Short Facebook and TikTok share links need the original address.')
  if(r.status===410)throw Error('This download has expired. Select Download above to refresh the list.')
  if([429,502,503,504].includes(r.status))throw Error('The video service is busy. Please try again shortly.')
  throw Error(path==='extract'?'The source did not provide a public download. Try another public post or choose a file.':'The source could not send this track. Refresh the list or choose another quality.')
 }
 return r
}
const positive=n=>Number.isFinite(n)&&n>0?Math.round(n):0
const safeToken=x=>typeof x==='string'&&x.length>0&&x.length<=24000
const rate=f=>positive(f.bitrate)
const total=tracks=>tracks.every(t=>positive(t.size))?tracks.reduce((n,t)=>n+t.size,0):0
const isMP4=f=>['mp4','m4a'].includes(f.ext)
const audioExt=f=>isMP4(f)?'m4a':f.ext
export function options(data){
 if(!Array.isArray(data?.formats))throw Error('No download information was returned.')
 const tracks=data.formats.filter(f=>f&&safeToken(f.token)&&!f.has_drm)
 const audios=tracks.filter(f=>f.kind==='audio'&&['m4a','webm','mp4','mp3','opus'].includes(f.ext)).sort((a,b)=>rate(b)-rate(a))
 const audio=audios.map(f=>({tracks:[f],ext:audioExt(f),size:positive(f.size),label:rate(f)?rate(f)+' kbps':'Original'}))
 const video=[]
 for(const f of tracks){
  if(!['video','both'].includes(f.kind)||!['mp4','webm'].includes(f.ext))continue
  const pair=f.kind==='video'?audios.find(a=>isMP4(f)?isMP4(a):a.ext==='webm'):null
  const parts=pair?[f,pair]:[f]
  const h=positive(f.height),w=positive(f.width)
  const height=w&&h?Math.min(w,h):h
  video.push({tracks:parts,ext:f.ext,height,fps:positive(f.fps),size:total(parts),silent:f.kind==='video'&&!pair,
   label:height?height+'p':'Original'})
 }
 video.sort((a,b)=>Number(a.silent)-Number(b.silent)||b.height-a.height||b.fps-a.fps||Number(isMP4(b))-Number(isMP4(a))||
   rate(b.tracks[0])-rate(a.tracks[0])||a.tracks.length-b.tracks.length)
 const unique=rows=>rows.filter((x,i)=>rows.findIndex(y=>y.ext===x.ext&&y.label===x.label&&y.fps===x.fps)===i)
 if(!video.length&&!audio.length&&data.notice!=='preview_only')throw Error('This post has no compatible video or audio tracks.')
 const best=audios[0]||video.slice().reverse().find(x=>x.tracks[0].kind==='both')?.tracks[0]
 const choices=unique(audio)
 if(best&&best.ext!=='mp3')choices.push({tracks:[best],ext:'mp3',label:'MP3',convert:true})
 return {title:String(data.title||'Video').slice(0,200),duration:positive(data.duration),
  thumbnail:safeToken(data.thumbnail)?data.thumbnail:null,video:unique(video),audio:choices}
}
export async function extractPost(value,signal){
 const url=publicPostURL(value)
 const r=await post('extract',{url},signal)
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Please retry when the video service is ready.')
 return options(await r.json())
}
export async function getCover(token,signal){
 const r=await post('stream',{token},signal)
 const pic=await r.blob()
 if(!/^image\/(jpeg|png|webp|avif)$/.test(pic.type)||!pic.size)throw Error('No preview')
 return pic
}
export async function getFile(info,item,signal,progress){
 const files=[]
 for(const track of item.tracks){
  const r=await post('stream',{token:track.token},signal)
  if(!/^(?:video\/|audio\/|application\/octet-stream)/i.test(r.headers.get('content-type')||''))throw Error('Unexpected response from the video source.')
  const file=await r.blob()
  if(file.size<128)throw Error('The source returned an incomplete download.')
  files.push(file)
 }
 const ext=item.ext
 const result=item.convert||files.length===2?
  await localVideoTask({files,ext,operation:item.convert?'audio':'mux'},signal,progress):files[0]
 const name=info.title.replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,90)||'Video'
 const type=({mp3:'audio/mpeg',m4a:'audio/mp4',opus:'audio/ogg'})[ext]||((item.tracks[0].kind==='audio'?'audio/':'video/')+ext)
 return new File([result],name+(item.label==='MP3'?'':' - '+item.label)+'.'+ext,{type})
}

// Browser adaptation of Universal Video Downloader's VideoSource and FormatInfo.
// manishmakwana94/universal-video-downloader@68d1daf, MIT (services/Universal-Video-Downloader.LICENSE).
// Use only media exposed to this origin by the host. Never execute a pasted page.
import {videoSource,publicPostURL,videoFile} from './webfiles.js?v=166f2b96d7dc'

function resolve(value,base,sameOrigin=false){
 const url=new URL(value,base)
 videoSource(url.href)
 if(sameOrigin&&url.origin!==base.origin)throw Error('This playlist links to another host. Use a direct video file.')
 return url
}
async function read(url,signal){
 let response
 try{
  response=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal})
 }catch(e){
  if(signal?.aborted)throw e
  throw Error('The host could not be reached or does not allow access from this browser. Try a direct MP4 or WebM link.')
 }
 if(response.status!==200||!response.body){
  await response.body?.cancel()
  throw Error('The host did not supply a public video. Check the URL and permissions.')
 }
 return response
}
async function metadata(response){
 const reader=response.body.getReader(),decoder=new TextDecoder()
 let size=0,text=''
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)return text+decoder.decode()
   size+=value.length
   if(size>4*1024*1024)throw Error('This page or playlist is too large to inspect. Try a direct file.')
   text+=decoder.decode(value,{stream:true})
  }
 }finally{await reader.cancel()}
}
function result(title,items){
 const formats=items.sort((a,b)=>b.height-a.height||b.bandwidth-a.bandwidth||Number(b.ext==='mp4')-Number(a.ext==='mp4'))
 formats.forEach((item,i)=>{item.format_id=String(i);item.resolution=item.height?item.height+'p':'Original'})
 return {title:title.slice(0,160),formats}
}
function sourceHeight(value){
 const text=String(value||'').trim()
 const match=text.match(/^(?:\d{2,5}x)?(\d{2,5})$/i)||text.match(/\b(\d{2,5})p\b/i)
 return Number(match?.[1]||0)
}
export function pageFormats(text,base){
 const page=document.createElement('template')
 page.innerHTML=text
 const doc=page.content,items=new Map()
 let title=doc.querySelector('title')?.textContent.trim()||base.hostname
 function add(src,type,size){
  if(typeof src!=='string'||!src.trim())return
  let url
  try{url=resolve(src,base)}catch{return}
  const ext=String(type||'').match(/^video\/(mp4|webm)\b/i)?.[1]||url.pathname.match(/\.(mp4|webm)$/i)?.[1]
  if(!ext)return
  const height=sourceHeight(size)
  if(items.has(url.href)&&!height)return
  items.set(url.href,{url,height,ext:ext.toLowerCase(),bandwidth:0})
 }
 for(const video of doc.querySelectorAll('video')){
  for(const el of [video,...video.querySelectorAll('source[src]')]){
   const attr=name=>el.getAttribute(name)
   const size=['data-height','data-resolution','data-quality','label','res','size'].map(attr).find(sourceHeight)
   add(attr('src'),attr('type'),size)
  }
  if(items.size)break
 }
 // Read publisher-provided metadata only. Do not run scripts or load embeds.
 if(!items.size){
  for(const node of doc.querySelectorAll('script[type="application/ld+json"]')){
   let data
   try{data=JSON.parse(node.textContent)}catch{continue}
   const nodes=Array.isArray(data)?data:Array.isArray(data?.['@graph'])?data['@graph']:[data]
   for(const obj of nodes){
    if(obj?.['@type']!=='VideoObject')continue
    for(const media of [obj,...[].concat(obj.encoding||[])]){
     add(media?.contentUrl,media?.encodingFormat,media?.height?.value||media?.height)
    }
    if(items.size){
     if(typeof obj.name==='string')title=obj.name
     break
    }
   }
   if(items.size)break
  }
 }
 if(!items.size){
  let current
  for(const tag of doc.querySelectorAll('meta[property^="og:video"]')){
   const property=tag.getAttribute('property'),value=tag.getAttribute('content')
   if(['og:video','og:video:url','og:video:secure_url'].includes(property)){
    if(current)add(current.src,current.type,current.height)
    current={src:value}
   }else if(current&&property==='og:video:type')current.type=value
   else if(current&&property==='og:video:height')current.height=value
  }
  if(current)add(current.src,current.type,current.height)
 }
 if(!items.size)throw Error('No downloadable video found. Try a direct MP4 or WebM link.')
 return result(title,[...items.values()])
}

const invalid='Only complete, unencrypted HLS recordings with self-contained video tracks are supported.'
export function playlist(text,base){
 const lines=text.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(lines[0]!=='#EXTM3U'||lines.some(s=>/^#EXT-X-(?:KEY|SESSION-KEY|BYTERANGE|DISCONTINUITY|GAP|PART|I-FRAMES-ONLY)\b/.test(s)))throw Error(invalid)
 const variants=[]
 for(const [i,line] of lines.entries()){
  if(!line.startsWith('#EXT-X-STREAM-INF:'))continue
  // Never offer a video-only variant as a complete download when sound is separate.
  if(/(?:[:,])(?:AUDIO|VIDEO)=/.test(line)||!lines[i+1]||lines[i+1].startsWith('#'))continue
  const height=Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]||0)
  const bandwidth=Number(line.match(/[:,]BANDWIDTH=(\d+)/)?.[1]||0)
  const url=resolve(lines[i+1],base,true)
  variants.push({height,bandwidth,url,ext:'hls'})
 }
 if(variants.length)return result(base.hostname,variants)
 const segments=lines.filter(s=>!s.startsWith('#'))
 if(!lines.includes('#EXT-X-ENDLIST')||!segments.length||segments.length!==lines.filter(s=>s.startsWith('#EXTINF:')).length)throw Error(invalid)
 const maps=lines.filter(s=>s.startsWith('#EXT-X-MAP:'))
 const map=maps[0]?.match(/^#EXT-X-MAP:URI="([^"]+)"$/)?.[1]
 if(maps.length>1||maps.length&&!map)throw Error(invalid)
 const files=(map?[map,...segments]:segments).map(s=>resolve(s,base,true))
 return result(base.hostname,[{height:0,bandwidth:0,url:base,ext:map?'mp4':'ts',files}])
}
async function join(format,signal,progress){
 const parts=[]
 for(const [i,url] of format.files.entries()){
  const part=await (await read(url,signal)).blob()
  const head=new Uint8Array(await part.slice(0,384).arrayBuffer())
  const boxes=new TextDecoder().decode(head)
  if(format.ext==='ts'?(head[0]!==71||head[188]!==71||part.size%188):
    (i===0?!/ftyp/.test(boxes):!/(styp|moof|sidx)/.test(boxes)))throw Error('Unsupported or incomplete media segment.')
  parts.push(part)
  progress(Math.round(parts.length*100/format.files.length))
 }
 return new File(parts,'video.'+format.ext,{type:format.ext==='ts'?'video/mp2t':'video/mp4'})
}
export class BrowserVideoSource{
 async extract(value,signal){
  const parsed=videoSource(value)
  const url=parsed.platform?new URL(publicPostURL(value)):parsed.url
  const r=await read(url,signal)
  const type=r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()||''
  if(type==='text/html')return pageFormats(await metadata(r),url)
  if(/mpegurl/.test(type)||/\.m3u8$/i.test(url.pathname))return playlist(await metadata(r),url)
  return {file:await videoFile(r)}
 }
 async download(info,format_id,signal,progress=()=>{}){
  let item=info.formats.find(f=>f.format_id===format_id)
  if(!item)throw Error('Select a listed quality.')
  if(item.ext==='hls'){
   const media=playlist(await metadata(await read(item.url,signal)),item.url)
   item=media.formats[0]
   if(!item.files)throw Error(invalid)
  }
  if(item.files)return join(item,signal,progress)
  return videoFile(await read(item.url,signal))
 }
}

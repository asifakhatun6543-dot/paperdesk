import {publicPostURL,videoFile} from './webfiles.js?v=166f2b96d7dc'
const origin='https://api.pdfwithlove.in'

async function post(path,data,signal){
 let response
 try{
  response=await fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/json'},
   credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal,body:JSON.stringify(data)})
 }catch(e){
  if(signal.aborted)throw e
  throw Error('Video service unavailable. Try a direct MP4 or WebM link, or use a file.')
 }
 if(!response.ok){
  await response.body?.cancel()
  if([429,503].includes(response.status))throw Error('The video service is temporarily busy. Try again later.')
  if(response.status===400)throw Error('Paste the original public video URL. Shortened Facebook links are not supported.')
  if(response.status===504)throw Error('Video processing timed out. Try a shorter clip.')
  if(response.status===413)throw Error('This clip is too large for the video service.')
  throw Error('No downloadable format found. The source may restrict access, or the video may exceed 256 MB.')
 }
 return response
}
export class HostedVideoSource{
 async extract(value,signal){
  const url=publicPostURL(value)
  const reply=await post('/api/extract',{url},signal)
  if(!reply.headers.get('content-type')?.includes('application/json'))throw Error('The downloader did not return a format list.')
  const data=await reply.json()
  if(!Array.isArray(data?.formats)||data.playlist_entries?.length||data.age_limit>0||data.has_drm||data.is_live||
    (data.availability&&data.availability!=='public'))throw Error('Choose one unrestricted public video.')
  const formats=[]
  for(const item of data.formats){
   if(!item||item.has_drm||item.vcodec==='none'||item.acodec==='none'||!['mp4','webm'].includes(item.ext))continue
   const height=Number(String(item.resolution||item.height||'').match(/^(?:\d+x)?(\d{2,5})(?:p\d*)?$/i)?.[1])
   if(!height||!/^[-\w.]+(?:\+[-\w.]+)?$/.test(item.format_id||''))continue
   formats.push({height,resolution:height+'p',format_id:String(item.format_id),ext:item.ext,
    filesize:Number.isSafeInteger(item.filesize)&&item.filesize>0?item.filesize:0,url:new URL(url)})
  }
  formats.sort((a,b)=>b.height-a.height||Number(b.ext==='mp4')-Number(a.ext==='mp4')||b.filesize-a.filesize)
  const choices=formats.filter((f,i)=>formats.findIndex(g=>g.height===f.height&&g.ext===f.ext)===i)
  if(!choices.length)throw Error('Universal Video Downloader did not return a playable quality for this link.')
  return {title:String(data.title||'Video').slice(0,160),formats:choices}
 }
 async download(info,id,signal){
  const item=info.formats.find(f=>f.format_id===id)
  if(!item)throw Error('Choose a listed quality.')
  const reply=await post('/api/file',{url:publicPostURL(item.url.href),format_id:id},signal)
  if(reply.headers.get('content-type')?.includes('json'))throw Error('The downloader returned a job instead of a file.')
  return videoFile(reply)
 }
}

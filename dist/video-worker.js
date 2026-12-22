// Isolated, single-use worker. External requests are limited to versioned runtime assets.
// User URLs, metadata and file contents never go to the runtime CDN.
const python='https://cdn.jsdelivr.net/npm/pyodide@0.29.3/'
const ffmpeg='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/'
const pins=new Map([
 [ffmpeg+'ffmpeg-core.js','sha384-9KlAmgHu5wDqdgQvFhQGZOtKdCwGcMppDhM/kBkUpZ5LS7KGuAHbE+NgtJQEf84i'],
 [ffmpeg+'ffmpeg-core.wasm','sha384-U1VDhkPYrM3wTCT4/vjSpSsKqG/UjljYrYCI4hBSJ02svbCkxuCi6U6u/peg5vpW'],
 [python+'pyodide-lock.json','sha384-ouUBrsjlVW6VZ9nFEExCgPrCekncxyncvg//bRCwIEv8VMhM/oaPI5OmmCuQcjCW'],
 [python+'pyodide.asm.js','sha384-H/2VLTcLlId+2q+XryOhG/nGawPSusslAGPNvqdOA4U5cHJX+UFEzL0fEM1jEf0b'],
 [python+'pyodide.asm.wasm','sha384-W3dDz77bydlUojTtAGEnjta8TodphdFrtejY4+BmoIXgXs1o+W8t6byLJ71jkOyN'],
 [python+'pyodide.mjs','sha384-Iww9yGcV6enS7iZOc/arkzRoBL2UMCEwHsvc9CPwSlSSrbQC2K/OnwFh1GF5SUi5'],
 [python+'python_stdlib.zip','sha384-N6oQlVvCCt2KTb4E08U9ctVKPkEv8zlBwyOwgAG1fmS3H5XQA4j0lLbWa+kDvlsU'],
])
const nativeFetch=fetch.bind(self)
self.fetch=async resource=>{
 const url=resource.url||String(resource)
 if(!pins.has(url))throw Error('Unexpected runtime request')
 const r=await nativeFetch(url,{integrity:pins.get(url),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
 if(!r.ok)throw Error('Runtime unavailable')
 return r
}
async function moduleFrom(url){
 const script=URL.createObjectURL(new Blob([await (await fetch(url)).arrayBuffer()],{type:'text/javascript'}))
 try{return await import(script)}finally{URL.revokeObjectURL(script)}
}
async function parse(job){
 const [{loadPyodide},,code]=await Promise.all([
  moduleFrom(python+'pyodide.mjs'),moduleFrom(python+'pyodide.asm.js'),
  nativeFetch(new URL('./video_formats.py?v=4cb6fde85a6d',import.meta.url),{mode:'same-origin',credentials:'omit'}).then(r=>{
   if(!r.ok)throw Error('Parser unavailable')
   return r.text()
  })
 ])
 const py=await loadPyodide({indexURL:python})
 py.runPython(code)
 const extract=py.globals.get('extract')
 try{return JSON.parse(extract(job.raw,job.base,job.kind))}finally{extract.destroy()}
}
async function convert({files,operation,ext,height}){
 const [{default:createCore},wasmBinary]=await Promise.all([
  moduleFrom(ffmpeg+'ffmpeg-core.js'),fetch(ffmpeg+'ffmpeg-core.wasm').then(r=>r.arrayBuffer())
 ])
 const core=await createCore({wasmBinary:new Uint8Array(wasmBinary)})
 const args=['-hide_banner','-loglevel','error','-threads','1']
 for(const [i,file] of files.entries()){
  const name='input'+i
  core.FS.writeFile(name,new Uint8Array(await file.arrayBuffer()),{canOwn:true})
  args.push('-protocol_whitelist','file','-format_whitelist','mov,matroska,webm,mpegts','-i',name)
 }
 if(operation==='audio'){
  args.push('-map','0:a:0','-map_metadata','-1','-vn','-c:a','libmp3lame','-q:a','2')
 }else{
  args.push('-map','0:v:0','-map',files.length===2?'1:a:0':'0:a:0?','-map_metadata','-1')
 }
 if(operation==='mux')args.push('-c','copy')
 else if(operation!=='audio'){
  const target=height?String(Number(height)):'trunc(ih/2)*2'
  args.push('-vf','scale=-2:'+target,'-c:v','libx264','-threads','1','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k')
 }
 if(ext==='mp4')args.push('-movflags','+faststart')
 const output='result.'+ext
 let last=-1
 core.setProgress(({progress})=>{
  const value=Math.min(99,Math.floor(progress*100))
  if(value>last){last=value;postMessage({progress:value})}
 })
 if(core.exec(...args,output)!==0)throw Error('Media conversion failed')
 const bytes=core.FS.readFile(output)
 if(bytes.length<128)throw Error('Empty download')
 return new Blob([bytes],{type:operation==='audio'?'audio/mpeg':'video/'+ext})
}
self.onmessage=async({data})=>{
 try{
  const result=data.operation==='parse'?await parse(data):await convert(data)
  postMessage({result})
 }catch{
  postMessage({error:data.operation==='parse'?'Could not start the on-device video reader. Check your connection and retry.':'This device could not process the file. Try the original or a shorter clip.'})
 }
}

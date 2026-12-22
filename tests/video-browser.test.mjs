import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BrowserVideoSource,playlist} from '../dist/uvd.js'

const base=new URL('https://media.example.org/clips/master.m3u8')
const master=`#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=450000,RESOLUTION=640x360
360.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=1280x720
720.m3u8`
const vod='#EXTM3U\n#EXTINF:2,\npart.ts\n#EXT-X-ENDLIST'
const source=new BrowserVideoSource()
test('Read the manifest once and download just the selected quality',async t=>{
 const requests=[]
 const ts=new Uint8Array(376)
 ts[0]=ts[188]=71
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  requests.push(url.pathname)
  assert.equal(url.origin,base.origin)
  assert.equal(options.credentials,'omit')
  assert.equal(options.redirect,'error')
  assert.equal(options.referrerPolicy,'no-referrer')
  return new Response(url.pathname.endsWith('master.m3u8')?master:url.pathname.endsWith('.ts')?ts:vod)
 })
 const info=await source.extract(base.href)
 assert.deepEqual(info.formats.map(f=>f.resolution),['720p','360p'])
 assert.deepEqual(requests,[base.pathname])
 await assert.rejects(source.download(info,'unknown'),/listed/)
 const output=await source.download(info,'1')
 assert.deepEqual(requests,[base.pathname,'/clips/360.m3u8','/clips/part.ts'])
 assert.deepEqual(new Uint8Array(await output.arrayBuffer()),ts)
})
test('Do not download protected, live, incomplete or separately muxed media',()=>{
 for(const value of [vod.replace('#EXT-X-ENDLIST',''),vod.replace('part.ts','https://example.net/part.ts'),
  vod+'\n#EXT-X-KEY:METHOD=AES-128',vod+'\n#EXT-X-BYTERANGE:123',vod+'\n#EXT-X-DISCONTINUITY',
  master.replaceAll('BANDWIDTH','AUDIO="aud",BANDWIDTH'),vod.replace('part.ts','http://example.org/part.ts')]){
  assert.throws(()=>playlist(value,base))
 }
})
test('Social check only contacts the source, without tracking parameters or fallback',async t=>{
 const calls=[]
 t.mock.method(globalThis,'fetch',async url=>{calls.push(url.href);throw new TypeError('blocked')})
 await assert.rejects(source.extract('https://youtu.be/abcdefghijk?si=private'),/host/)
 assert.deepEqual(calls,['https://youtu.be/abcdefghijk'])
})
test('Direct file is validated and read once',async t=>{
 const bytes=readFileSync(new URL('../dist/samples/demo.webm',import.meta.url))
 const request=t.mock.method(globalThis,'fetch',async()=>new Response(bytes,{headers:{'content-type':'video/webm'}}))
 const result=await source.extract('https://media.example.org/test.webm')
 assert.equal(result.file.size,bytes.length)
 assert.equal(request.mock.callCount(),1)
})
test('An aborted browser request never starts another download',async t=>{
 const controller=new AbortController()
 controller.abort()
 const request=t.mock.method(globalThis,'fetch',async(url,options)=>options.signal.throwIfAborted())
 await assert.rejects(source.extract(base.href,controller.signal),{name:'AbortError'})
 assert.equal(request.mock.callCount(),1)
})
test('The downloader displays an inline error without redirecting blocked posts',async t=>{
 globalThis.location=new URL('https://pdfwithlove.in/?tool=video')
 const {checkVideo}=await import('../dist/video.js')
 t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('blocked')})
 const box={hidden:true,isConnected:true}
 await assert.rejects(checkVideo('https://youtu.be/abcdefghijk',box,new AbortController().signal,()=>assert.fail()),/Video service unavailable/)
 assert.equal(box.hidden,true)
})
test('Best HLS quality is ordered by resolution and then bandwidth',()=>{
 const info=playlist(master+'\n#EXT-X-STREAM-INF:BANDWIDTH=1600000,RESOLUTION=1280x720\n720hq.m3u8',base)
 assert.deepEqual(info.formats.map(f=>f.url.pathname),['/clips/720hq.m3u8','/clips/720.m3u8','/clips/360.m3u8'])
})
test('Cancelling a WebAssembly operation terminates its worker',async t=>{
 const {localVideoTask}=await import('../dist/video-wasm.js')
 const previous=globalThis.Worker
 let terminated=false
 globalThis.Worker=class{
  postMessage(){}
  terminate(){terminated=true}
 }
 t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker})
 const ac=new AbortController()
 const task=localVideoTask({operation:'parse'},ac.signal)
 ac.abort()
 await assert.rejects(task,{name:'AbortError'})
 assert.ok(terminated)
})
test('Social posts use only the fixed API and download the selected public format',async t=>{
 const {HostedVideoSource}=await import('../dist/hosted-video.js')
 const service=new HostedVideoSource()
 const signal=new AbortController().signal
 const url='https://youtu.be/abcdefghijk'
 const sample=readFileSync(new URL('../dist/samples/demo.webm',import.meta.url))
 const calls=[]
 t.mock.method(globalThis,'fetch',async(endpoint,opts)=>{
  assert.equal(opts.credentials,'omit')
  assert.equal(opts.redirect,'error')
  assert.equal(opts.signal,signal)
  calls.push([endpoint,JSON.parse(opts.body)])
  if(endpoint.endsWith('/file'))return new Response(sample,{headers:{'content-type':'video/webm'}})
  return Response.json({title:'Sample',formats:[
   {format_id:'1',height:144,ext:'webm'},
   {format_id:'2+3',height:720,ext:'mp4'},
   {format_id:'4',height:1080,ext:'mp4',has_drm:true}
  ]})
 })
 const info=await service.extract(url+'?si=private#fragment',signal)
 assert.deepEqual(info.formats.map(f=>f.resolution),['720p','144p'])
 await assert.rejects(service.download(info,'4',signal),/listed/)
 const file=await service.download(info,'1',signal)
 assert.equal(file.size,sample.length)
 assert.deepEqual(calls,[['https://api.pdfwithlove.in/api/extract',{url}],['https://api.pdfwithlove.in/api/file',{url,format_id:'1'}]])
})

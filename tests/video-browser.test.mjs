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
 const {extractPost}=await import('../dist/social-video.js')
 const requests=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('blocked')})
 await assert.rejects(extractPost('https://youtu.be/abcdefghijk',new AbortController().signal),/video service could not be reached/i)
 assert.equal(requests.mock.callCount(),1)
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

test('Render sorts real video options, pairs audio and preserves native audio choices',async t=>{
 const {extractPost,getFile,getCover}=await import('../dist/social-video.js')
 const sample=readFileSync(new URL('../dist/samples/demo.webm',import.meta.url))
 const calls=[]
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(opts.redirect,'error')
  assert.equal(opts.cache,'no-store')
  assert.equal(opts.credentials,'omit')
  const input=JSON.parse(opts.body)
  calls.push([url,input])
  if(url.endsWith('extract'))return Response.json({title:'My clip',thumbnail:'thumb',formats:[
   {token:'s',ext:'webm',kind:'both',height:144},
   {token:'v',ext:'mp4',kind:'video',height:1080},
   {token:'a',ext:'m4a',kind:'audio',bitrate:128},
   {token:'x',ext:'mp4',has_drm:true,kind:'both',height:2160}]})
  return new Response(sample,{headers:{'Content-Type':input.token==='thumb'?'image/png':'video/webm'}})
 })
 const s=new AbortController().signal
 const info=await extractPost('https://youtu.be/abcdefghijk?si=abc#link',s)
 assert.deepEqual(info.video.map(f=>f.label),['1080p','144p'])
 assert.deepEqual(info.video[0].tracks.map(x=>x.token),['v','a'])
 assert.deepEqual(info.audio.map(x=>x.ext),['m4a','mp3'])
 assert.equal(calls.length,1)
 assert.equal((await getCover(info.thumbnail,s)).type,'image/png')
 assert.equal((await getFile(info,info.video[1],s)).size,sample.length)
 assert.deepEqual(calls,[['https://serverless-ou3r.onrender.com/pwl/extract',{url:'https://youtu.be/abcdefghijk'}],
 ['https://serverless-ou3r.onrender.com/pwl/stream',{token:'thumb'}],
 ['https://serverless-ou3r.onrender.com/pwl/stream',{token:'s'}]])
})
test('Preview-only posts never offer invented download options',async()=>{
 const {options}=await import('../dist/social-video.js')
 const info=options({title:'Clip',notice:'preview_only',formats:[]})
 assert.deepEqual(info.video,[])
 assert.deepEqual(info.audio,[])
 assert.throws(()=>options({formats:[]}))
 const silent=options({formats:[{kind:'video',ext:'webm',token:'v',height:720}]})
 assert.equal(silent.video[0].silent,true)
 assert.equal(silent.audio.length,0)
})

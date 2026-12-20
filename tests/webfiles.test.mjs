import test from 'node:test'
import assert from 'node:assert/strict'
import {directVideo,videoSource,htmlDocument} from '../dist/webfiles.js'
import {readFileSync} from 'node:fs'
test('Only direct HTTPS links, with social posts routed to exports',()=>{
 for(const link of ['file:///a','http://test.invalid/','https://a:b@test.invalid','bad'])assert.throws(()=>videoSource(link))
 for(const host of ['youtu.be','www.youtube.com','m.instagram.com','facebook.com','fb.watch'])
  assert.ok(videoSource('https://'+host+'/x').platform)
 assert.equal(videoSource('https://youtube.com.example.org/x').platform,undefined)
})
test('Download validation without a fixed byte cap',async t=>{
 const signal=new AbortController().signal
 const data=new Uint8Array(512)
 data.set(new TextEncoder().encode('ftypisom'),4)
 const reply=t.mock.method(globalThis,'fetch',async (url,opts)=>{
  assert.equal(opts.credentials,'omit')
  assert.equal(opts.referrerPolicy,'no-referrer')
  return new Response(data,{headers:{'Content-Type':'video/mp4'}})
 })
 const url='https://example.org/source'
 assert.equal((await directVideo(url,signal)).size,512)
 reply.mock.mockImplementation(async()=>new Response('login page'))
 await assert.rejects(directVideo(url,signal),/supported video/)
 reply.mock.mockImplementation(async()=>new Response(data,{headers:{'Content-Type':'video/mp4','Content-Length':'120000000'}}))
 assert.equal((await directVideo(url,signal)).size,512)
})
test('HTML output is self-contained with a restrictive policy and all new pages are linked',()=>{
 assert.match(htmlDocument(''),/default-src 'none'/)
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const sitemap=read('sitemap.xml')
 for(const id of ['pdfhtml','htmlpdf','htmltext','htmlword','texthtml','video']){
  assert.ok(sitemap.includes('/tools/'+id+'/'))
  assert.ok(read('tools/'+id+'/index.html').includes('?tool='+id))
 }
})

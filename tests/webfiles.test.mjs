import test from 'node:test'
import assert from 'node:assert/strict'
import {directVideo,videoSource,htmlDocument,publicPostURL} from '../dist/webfiles.js'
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

test('Social requests send a public post path without tracking or credentials',()=>{
 assert.equal(publicPostURL('https://youtu.be/YE7VzlLtp-4?si=test#private'),'https://youtu.be/YE7VzlLtp-4')
 assert.equal(publicPostURL('https://youtube.com/watch?list=id&v=YE7VzlLtp-4&other=2'),'https://youtube.com/watch?v=YE7VzlLtp-4')
 assert.equal(publicPostURL('https://www.instagram.com/reel/123/?igsh=a'),'https://www.instagram.com/reel/123/')
 assert.equal(publicPostURL('https://facebook.com/watch/?v=123&other=a'),'https://facebook.com/watch/?v=123')
 for(const link of ['https://example.org/file.mp4','https://youtube.com:444/watch','https://user:pwd@instagram.com/p/123'])assert.throws(()=>publicPostURL(link))
})

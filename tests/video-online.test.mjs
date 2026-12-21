import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {platforms} from '../dist/webfiles.js'

globalThis.location=new URL('https://pdfwithlove.in/?tool=video')
const {socialOptions,online}=await import('../dist/video.js')
function frame(){
 const elements={}
 function node(){
  return {children:[],append(child){this.children.push(child)},replaceChildren(...children){this.children=children},
   querySelectorAll(){return this.children},click(){this.clicked=true},remove(){}}
 }
 globalThis.document={createElement:node,querySelector:()=>null}
 const get=key=>elements[key]??=node()
 get('.qualities').nextElementSibling=get('small')
 return {querySelector:get,isConnected:true,hidden:true,scrollIntoView(){}}
}
test('Social check and download use the selected public quality and omit credentials',async t=>{
 assert.equal(online,true)
 const sample=readFileSync(new URL('../dist/samples/demo.webm',import.meta.url))
 const box=frame(),get=box.querySelector
 let count=0
 t.mock.method(globalThis,'fetch',async (target,options)=>{
  assert.match(target,/^https:\/\/[a-z0-9-]+\.onrender\.com\/video$/)
  assert.equal(options.credentials,'omit')
  assert.equal(options.redirect,'error')
  const {url,format}=JSON.parse(options.body)
  assert.equal(url,'https://youtu.be/YE7VzlLtp-4')
  if(!format)return Response.json({title:'Sample',formats:[{id:'144',label:'144p · WEBM'}]})
  assert.equal(format,'144')
  return new Response(sample,{headers:{'Content-Type':'video/webm'}})
 })
 await socialOptions('https://youtu.be/YE7VzlLtp-4?si=tracking',box,new AbortController().signal,()=>count++,platforms[0])
 const [button]=get('.qualities').children
 assert.equal(button.textContent,'144p · WEBM')
 assert.equal(box.hidden,false)
 t.mock.method(globalThis,'setTimeout',()=>0)
 await button.onclick()
 const [link]=get('small').children
 assert.equal(link.download,'pdfwithlove-144p.webm')
 assert.ok(link.clicked)
 assert.equal(count,1)
 URL.revokeObjectURL(link.href)
})
test('Unavailable social media offers a real export action and no invented quality',async t=>{
 const box=frame()
 t.mock.method(globalThis,'fetch',async()=>Response.json({error:'No public clip.'},{status:422}))
 await socialOptions('https://instagram.com/reel/abc/',box,new AbortController().signal,()=>assert.fail(),platforms[1])
 assert.equal(box.querySelector('a').href,platforms[1][2])
 assert.match(box.querySelector('p').textContent,/No public clip/)
 assert.equal(box.querySelector('.qualities').children.length,0)
})
test('Unpaired Local mode does not send a post to Render',async t=>{
 const mod=await import('../dist/video.js')
 const box=frame()
 t.mock.method(globalThis,'fetch',()=>assert.fail('unexpected request'))
 mod.selectVideoMode('local')
 assert.equal(mod.hasVideoService,false)
 assert.match(mod.videoModes(),/PDFWITHLOVE-Local-Windows.zip/)
 await assert.rejects(mod.socialOptions('https://youtu.be/YE7VzlLtp-4',box,new AbortController().signal,()=>{},platforms[0]),/Start.cmd/)
 mod.selectVideoMode('online')
 assert.equal(mod.online,true)
})
test('Paired quality check and save stay on loopback, token never goes online',async t=>{
 const key='a'.repeat(43)
 globalThis.location=new URL('https://pdfwithlove.in/?tool=video&mode=local#helper=8765.'+key)
 globalThis.history={replaceState(a,b,path){assert.ok(!path.includes(key))}}
 const mod=await import('../dist/video.js?paired')
 assert.equal(mod.online,false)
 const box=frame()
 let saves=0
 t.mock.method(globalThis,'fetch',async(target,opts)=>{
  if(mod.online){
   assert.match(target,/^https:\/\/pdfwithlove-video\.onrender\.com/)
   assert.ok(!JSON.stringify(opts).includes(key))
  }else{
   assert.equal(target,'http://127.0.0.1:8765/video')
   assert.equal(opts.headers['X-PWL'],key)
  }
  if(JSON.parse(opts.body).format)return Response.json({saved:true})
  return Response.json({title:'Clip',formats:[{id:'18',label:'360p · MP4'}]})
 })
 const check=()=>mod.socialOptions('https://youtu.be/YE7VzlLtp-4',box,new AbortController().signal,()=>saves++,platforms[0])
 await check()
 await box.querySelector('.qualities').children[0].onclick()
 assert.equal(saves,1)
 mod.selectVideoMode('online')
 await check()
})

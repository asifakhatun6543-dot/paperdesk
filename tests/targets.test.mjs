import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {targetBytes,fitTarget,compressors,presets,controls} from '../dist/targets.js'
import {searchMeta,promiseFor} from '../dist/search-meta.js'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Custom sizes use decimal upload limits and reject invalid values',()=>{
 assert.equal(targetBytes('100','KB'),100000)
 assert.equal(targetBytes('1.5','MB'),1500000)
 assert.equal(targetBytes('.125','GB'),125000000)
 for(const bad of ['','-1','2GB','Infinity','0','1e30'])assert.throws(()=>targetBytes(bad,'MB'))
 assert.throws(()=>targetBytes('1','TB'))
})
test('Size search keeps high quality strictly below the limit with bounded retries',async()=>{
 let passes=0
 const best=await fitTarget(600,async r=>{passes++;return new Uint8Array(Math.round(100+1000*r))})
 assert.ok(best.length<600&&best.length>575)
 assert.ok(passes<=8)
 const fits={size:99}
 assert.equal(await fitTarget(100,()=>assert.fail('unnecessary re-encode'),fits),fits)
 assert.equal(await fitTarget(90,async()=>({size:110}),fits),fits)
 assert.equal((await fitTarget(90,async r=>({size:91+10*r}),fits)).size,91)
})
test('Public compressor links and workspace presets agree',()=>{
 assert.deepEqual(presets,['100kb','200kb','300kb','400kb','500kb','1mb'])
 for(const id of Object.keys(compressors)){
  const html=read('tools/'+id+'/index.html')
  for(const s of [...presets,'custom']){
   assert.ok(html.includes('class="sizeList"><input type="hidden" name="tool" value="'+id+'"'))
   assert.ok(html.includes('<button name="target" value="'+s+'">'))
   assert.ok(controls(id).includes('data-limit="'+s+'"'))
  }
 }
 assert.equal(controls('merge'),'')
})
test('All published tool descriptions match the app and show the privacy terms',()=>{
 const {tools}=JSON.parse(read('dist/catalog.json'))
 for(const tool of tools){
  const {title,description,summary}=searchMeta(tool)
  assert.ok(description.length<=160,tool.id)
  assert.ok(title.length<=70,tool.id)
  const html=read('tools/'+tool.id+'/index.html').replaceAll('&amp;','&').replaceAll('&#39;',"'")
  assert.ok(html.includes('<title>'+title+'</title>'),tool.id)
  assert.ok(html.includes('name="description" content="'+description+'"'),tool.id)
  assert.ok(html.includes('<p>'+summary+'</p>'),tool.id)
  const body=html.slice(html.indexOf('<body'))
  if(tool.accept.length)assert.ok(body.includes('<small class="benefits">'+promiseFor(tool)+'</small>'),tool.id)
  else assert.ok(!body.includes(promiseFor(tool)),tool.id)
  assert.match(description,/On-device · Free · No sign-up/)
 }
})

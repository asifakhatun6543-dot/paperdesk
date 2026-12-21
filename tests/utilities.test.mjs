import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {developer,utility} from '../dist/utilities.js'
import {matrix,payload} from '../dist/qr.js'
import {wav} from '../dist/media.js'
import read from '../dist/assets/jsqr.js'
const {tools}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)))
const tool=id=>tools.find(t=>t.id===id)

test('Developer outputs preserve Unicode and JSON numeric precision',async()=>{
 const source='{"n":9007199254740993,"message":"☕ नमस्ते / অসমীয়া","empty":[]}'
 const pretty=await (await utility(tool('jsonformat'),null,{source})).text()
 assert.equal(await developer('jsonmin',{source:pretty}),source)
 for(const id of ['urlcode','base64','hextext','jsonescape']){
  const encoded=await developer(id,{source,mode:'Encode'})
  assert.equal(await developer(id,{source:encoded,mode:'Decode'}),source)
 }
 await assert.rejects(developer('jsoncheck',{source:'{"missing":}'}))
 await assert.rejects(developer('radix',{source:'8',base:'8'}))
 assert.match(await developer('radix',{source:'ff',base:'16'}),/Base 10  255/)
})
test('CSV quotes, newlines, formula handling and code formatters',async()=>{
 const records=[{id:'a',title:'Hello,\n"world"'},{id:'b',title:'=1+1'}]
 const csv=await developer('jsoncsv',{source:JSON.stringify(records)})
 const parsed=JSON.parse(await developer('csvjson',{source:csv}))
 assert.equal(parsed[0].title,records[0].title)
 assert.equal(parsed[1].title,"'=1+1")
 for(const id of ['cssformat','htmlformat','jsformat']){
  const result=await utility(tool(id))
  assert.match(await result.text(),/\n/)
 }
})
test('QR data round-trips via a separate decoder',()=>{
 const wifi=payload('qrwifi',{ssid:'one;two',key:'a:b',auth:'WPA'})
 assert.equal(wifi,'WIFI:T:WPA;S:one\\;two;P:a\\:b;H:false;;')
 assert.throws(()=>payload('qrcode',{url:'javascript:alert(1)'}))
 assert.throws(()=>payload('qrgeo',{lat:'100',lng:'10'}))
 for(const text of [wifi,'অসমীয়া हिन्दी ♥',payload('qrcode',{url:'https://pdfwithlove.in/'})]){
  const code=matrix(text,'M'),n=code.getModuleCount(),w=(n+8)*6
  const data=new Uint8ClampedArray(w*w*4).fill(255)
  for(let i=0;i<n*6;i++)for(let j=0;j<n*6;j++)if(code.isDark(Math.floor(i/6),Math.floor(j/6))){
   const offset=4*((i+24)*w+j+24)
   data.fill(0,offset,offset+3)
  }
  assert.equal(read(data,w,w).data,text)
 }
})
test('WAV export trims, reverses and scales actual samples',async()=>{
 const b={duration:1,sampleRate:4,numberOfChannels:1,getChannelData:()=>[0,.5,.75,-1]}
 const output=async(id,o)=>new DataView(await wav(b,o,id).arrayBuffer())
 const trimmed=await output('cutwav',{start:'.25',end:'.75'})
 assert.equal(trimmed.byteLength,48)
 assert.equal(trimmed.getInt16(44,true),16384)
 assert.equal((await output('reversewav',{})).getInt16(44,true),-32768)
 assert.equal((await output('gainwav',{gain:200})).getInt16(48,true),32767)
 assert.throws(()=>wav(b,{start:'1',end:'.5'},'cutwav'))
})

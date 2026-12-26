import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {autoDownload} from '../dist/library.js'
import {pageSize,applyTone,createScanPDF} from '../dist/scanner.js'

const {tools}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)))

test('Converters request a download and editors and viewers keep manual save',()=>{
 for(const t of tools){
  if(['Convert','Conversions'].includes(t.group)||/\bconverter\b/i.test(t.title))
   assert.ok(autoDownload(t),t.id)
 }
 for(const id of ['scanpdf','imgformat','csvxls','docx2pdf','video-to-gif','svg-to-png','ocr'])
  assert.equal(autoDownload(tools.find(t=>t.id===id)),true,id)
 for(const id of ['pdfedit','docedit','pptedit','sheetedit','pdfview','jpgsmall','merge'])
  assert.equal(autoDownload(tools.find(t=>t.id===id)),false,id)
})

test('Scan page size follows the photo orientation',()=>{
 assert.deepEqual(pageSize('A4',600,900),[595,842])
 assert.deepEqual(pageSize('Letter',900,600),[792,612])
 assert.deepEqual(pageSize('Original ratio',600,900),[450,675])
})

test('Scan filters preserve alpha and distinguish light and dark areas',()=>{
 const p=new Uint8ClampedArray([255,0,0,255,210,210,210,99])
 applyTone(p,'Color')
 assert.equal(p[0],255)
 applyTone(p,'Grayscale')
 assert.deepEqual([...p],[76,76,76,255,210,210,210,99])
 applyTone(p,'Black and white')
 assert.deepEqual([...p],[0,0,0,255,255,255,255,99])
})

test('Pages are rotated and embedded in order, releasing images on success or failure',async t=>{
 const closed=[],pages=[]
 const noop=()=>{}
 const context={translate:noop,fillRect:noop,drawImage:noop,rotate:noop}
 globalThis.document={createElement:()=>({getContext:()=>context})}
 globalThis.createImageBitmap=async file=>({...file,close:()=>closed.push(file)})
 t.after(()=>{delete globalThis.document;delete globalThis.createImageBitmap})
 const files=[{width:5000,height:3000},{width:750,height:600}]
 const opts={angles:[90,0],mode:'A4'}
 const pdf={save:()=>42}
 const result=await createScanPDF(files,opts,pdf,(doc,c,w,h)=>{
  assert.equal(doc,pdf)
  pages.push([c.width,c.height,w,h])
 })
 assert.equal(result,42)
 assert.deepEqual(pages,[[1800,3000,595,842],[750,600,842,595]])
 assert.deepEqual(closed,files)
 await assert.rejects(createScanPDF(files,opts,pdf,()=>{throw Error('write error')}),/write error/)
 assert.deepEqual(closed,[...files,files[0]])
})

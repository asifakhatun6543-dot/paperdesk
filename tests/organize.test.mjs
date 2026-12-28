import {test} from 'node:test'
import assert from 'node:assert/strict'
import {reorder,stepPages,assemble} from '../dist/organize.js'
import {readFileSync} from 'node:fs'
globalThis.window=globalThis
await import('../dist/assets/documents.js')
const {browserJob}=await import('../dist/engine.js')

test('Move multi-selection as a group or one step, retaining relative order',()=>{
 const list=[1,2,3,4,5].map(id=>({id})),ids=new Set([2,3,5])
 const sequence=items=>items.map(x=>x.id)
 assert.deepEqual(sequence(stepPages(list,ids,-1)),[2,3,1,5,4])
 assert.deepEqual(sequence(stepPages(list,ids,1)),[1,4,2,3,5])
 assert.deepEqual(sequence(reorder(list,ids,0)),[2,3,5,1,4])
 assert.deepEqual(sequence(list),[1,2,3,4,5])
})

test('Rotate duplicates independently, add a blank and keep the original PDF intact',async()=>{
 const {PDFDocument}=PDFLib
 const source=await PDFDocument.create()
 source.addPage([420,610])
 const file=new File([await source.save()],'report.pdf')
 const ref={file,page:0,rotation:0}
 const result=await assemble([ref,{rotation:0,w:210,h:330},{...ref,rotation:90}],'out.pdf')
 const doc=await PDFDocument.load(await result.arrayBuffer())
 assert.deepEqual(doc.getPages().map(p=>[p.getWidth(),p.getRotation().angle]),[[420,0],[210,0],[420,90]])
 assert.equal(source.getPageCount(),1)
})

test('Select and populate an omitted Excel cell without replacing formulas',async()=>{
 const zip=new JSZip()
 zip.file('xl/workbook.xml','<workbook><sheets><sheet name="Sheet1" r:id="rId1"/></sheets></workbook>')
 zip.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
 zip.file('xl/worksheets/sheet1.xml','<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row><row r="3"><c r="C3"><f>A1+2</f><v>3</v></c></row></sheetData></worksheet>')
 const input=new File([await zip.generateAsync({type:'uint8array'})],'test.xlsx')
 const tools=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url))).tools
 const tool=tools.find(t=>t.id==='sheetedit')
 const result=await browserJob(tool,[input],{edits:{B2:{text:'New entry',emptyCell:true}}})
 const {items}=await browserJob(tool,[result],{},'inspect')
 assert.deepEqual(items.map(x=>[x.key,x.text]),[['A1','1'],['B2','New entry'],['C3','=A1+2']])
})

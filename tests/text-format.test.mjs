import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {safeURL} from '../dist/format-bar.js'
import {scanLines} from '../dist/scan.js'
import {hitBounds} from '../dist/page-cache.js'

globalThis.window=globalThis
await import('../dist/assets/documents.js')
const {browserJob}=await import('../dist/engine.js')

test('Hyperlinks accept web URLs and reject executable and credential schemes',()=>{
 assert.equal(safeURL(' https://example.com/path?q=1 '),'https://example.com/path?q=1')
 for(const url of ['file:///etc','javascript:alert(1)','data:text/html,hello','https://a:b@example.com','bad',''])assert.equal(safeURL(url),'')
})
test('OCR keeps isolated punctuation tokens and page hits follow edited widths',()=>{
 const words=['A',':','B','/','C','&','D','-','7'].map((text,i)=>({text,bbox:{x0:i*10,x1:i*10+6,y0:2,y1:16},confidence:94}))
 assert.deepEqual(scanLines({blocks:[{paragraphs:[{lines:[{words}]}]}]}).map(w=>w.text),words.map(w=>w.text))
 assert.equal(hitBounds({x:1,w:72,size:14,baseline:40},{w:30}).w,72)
})
test('XLSX link, formatting and rotation survive reopening without changing sibling cells',async()=>{
 const z=new JSZip()
 z.file('xl/workbook.xml','<workbook><sheets><sheet name="Data" r:id="a"/></sheets></workbook>')
 z.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="a" Target="worksheets/sheet1.xml"/></Relationships>')
 z.file('xl/styles.xml','<styleSheet><fonts count="1"><font><name val="Arial"/><sz val="11"/></font></fonts><cellXfs count="1"><xf fontId="0"/></cellXfs></styleSheet>')
 z.file('xl/worksheets/sheet1.xml','<worksheet><sheetData><row r="1"><c r="A1"><v>9</v></c><c r="B1"><v>18</v></c><c r="C1"><f>A1+B1</f></c></row></sheetData></worksheet>')
 const file=new File([await z.generateAsync({type:'uint8array'})],'values.xlsx')
 const tool=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url))).tools.find(t=>t.id==='sheetedit')
 const edited=await browserJob(tool,[file],{edits:{
  A1:{text:'21',size:16,bold:true,color:'#663311',angle:15,href:'https://example.com/'},
  C1:{text:'modified',numeric:false},
  A2:{text:'Copy',emptyCell:true,numeric:false}
 }})
 const inspect=f=>browserJob(tool,[f],{},'inspect').then(x=>x.items)
 const [a,b,c,d]=await inspect(edited)
 assert.equal(a.angle,15)
 assert.equal(a.href,'https://example.com/')
 assert.equal(a.color,'#663311')
 assert.equal(a.size,16)
 assert.equal(a.bold,true)
 assert.equal(b.size,11)
 assert.equal(b.bold,false)
 assert.equal(c.text,'=A1+B1')
 assert.equal(d.text,'Copy')
 const cleared=await browserJob(tool,[edited],{edits:{A1:{text:'21',href:''}}})
 assert.equal((await inspect(cleared))[0].href,undefined)
 assert.equal((await inspect(file))[0].text,'9')
})

test('Editor OCR recognizes available script hints and probes unknown scans automatically',async()=>{
 const {ocrLanguage}=await import('../dist/engine.js')
 assert.equal(ocrLanguage('Invoices and 0102'),'auto')
 assert.equal(ocrLanguage(''),'auto')
 assert.equal(ocrLanguage('ভাৰত'),'asm')
 assert.equal(ocrLanguage('বাংলা'),'ben')
 assert.equal(ocrLanguage('नमस्ते'),'hin')
})

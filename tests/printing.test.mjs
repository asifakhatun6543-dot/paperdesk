import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.window=globalThis
await import('../dist/assets/documents.js')
const {browserJob,printSheets}=await import('../dist/engine.js')
const {tools}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)))

test('The printable workbook follows the edit snapshot and skips hidden data',async()=>{
 const zip=new JSZip()
 zip.file('xl/workbook.xml','<workbook><sheets><sheet name="A" r:id="a"/><sheet name="B" state="hidden" r:id="b"/><sheet name="C" r:id="c"/></sheets></workbook>')
 zip.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="a" Target="a.xml"/><Relationship Id="c" Target="c.xml"/></Relationships>')
 zip.file('xl/a.xml','<worksheet><cols><col min="2" max="2" hidden="1"/></cols><sheetData><row><c r="A1"><v>8</v></c><c r="B1"><v>17</v></c><c r="C1"><v>0</v></c></row><row hidden="1"><c r="A2"><v>3</v></c></row></sheetData></worksheet>')
 zip.file('xl/c.xml','<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>Last page</t></is></c></row></sheetData></worksheet>')
 const file=new File([await zip.generateAsync({type:'uint8array'})],'report.xlsx')
 const edited=await browserJob(tools.find(t=>t.id==='sheetedit'),[file],{edits:{A1:{text:'42',numeric:true}}})
 const sheets=await printSheets(edited)
 const output=sheets.map(sheet=>sheet.rows.map(row=>sheet.columns.map(n=>row[n])))
 assert.deepEqual(output,[[[42,0]],[['Last page']]])
 assert.equal((await printSheets(file))[0].rows[0][0],8)
})

async function drawingSheet(anchors,rows='',cols=''){
 const zip=new JSZip()
 zip.file('xl/workbook.xml','<workbook><sheets><sheet name="Graphic" r:id="a"/></sheets></workbook>')
 zip.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="a" Target="a.xml"/></Relationships>')
 zip.file('xl/a.xml','<worksheet><cols>'+cols+'</cols><sheetData>'+rows+'</sheetData><drawing r:id="drawing"/></worksheet>')
 zip.file('xl/_rels/a.xml.rels','<Relationships><Relationship Id="drawing" Target="drawing.xml"/></Relationships>')
 zip.file('xl/drawing.xml','<wsDr>'+anchors+'</wsDr>')
 zip.file('xl/_rels/drawing.xml.rels','<Relationships><Relationship Id="code" Target="code.png"/></Relationships>')
 zip.file('xl/code.png','image bytes')
 return new File([await zip.generateAsync({type:'uint8array'})],'barcode.xlsx')
}
const anchor=(col,row,props='',flags='')=>'<oneCellAnchor><from><col>'+col+'</col><row>'+row+'</row></from><ext cx="952500" cy="476250"/><pic><nvPicPr><cNvPr name="Barcode" '+props+'/></nvPicPr><blipFill><a:blip r:embed="code"/></blipFill></pic><clientData '+flags+'/></oneCellAnchor>'

test('Print includes a picture-only worksheet and retains its sparse cell position',async()=>{
 const [sheet]=await printSheets(await drawingSheet(anchor(2,4)))
 assert.equal(sheet.rows.length,5)
 assert.deepEqual(sheet.columns,[0,1,2])
 assert.equal(sheet.pictures.length,1)
 const {img,...pos}=sheet.pictures[0]
 assert.equal(await img.text(),'image bytes')
 assert.deepEqual(pos,{row:4,col:2,w:100,h:50,dx:0,dy:0})
})

test('Print omits hidden graphics, hidden anchors and objects marked nonprinting',async()=>{
 const file=await drawingSheet(anchor(0,0)+anchor(1,3)+anchor(0,1,'hidden="1"')+
  anchor(0,2,'','fPrintsWithSheet="false"')+anchor(2,3),
  '<row r="1" hidden="true"/><row r="4"><c r="A4"><v>42</v></c></row>',
  '<col min="2" max="2" hidden="1"/>')
 const [sheet]=await printSheets(file)
 assert.deepEqual(sheet.columns,[0,2])
 assert.deepEqual(sheet.pictures.map(p=>[p.col,p.row]),[[2,2]])
 assert.equal(sheet.rows[2][0],42)
})

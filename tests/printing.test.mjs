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

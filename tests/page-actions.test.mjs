import {test} from 'node:test'
import assert from 'node:assert/strict'
import {changePages,pageRange} from '../dist/page-actions.js'
globalThis.window=globalThis
await import('../dist/assets/documents.js')
const {PDFDocument,degrees}=window.PDFLib

async function sample(){
 const doc=await PDFDocument.create()
 doc.addPage([400,700])
 doc.addPage([600,300]).setRotation(degrees(90))
 return new File([await doc.save()],'source.pdf')
}
async function pages(file){
 const doc=await PDFDocument.load(await file.arrayBuffer())
 return doc.getPages().map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle])
}

test('Range parser checks bounds and applies overlapping selections once',()=>{
 assert.deepEqual([...pageRange('2, 4-6, 5',7)],[1,3,4,5])
 for(const invalid of ['0','2-1','1,','1-99','abc','-1'])assert.throws(()=>pageRange(invalid,8))
})

test('Insert directly below a rotated page, move a page and preserve the source',async()=>{
 const original=await sample()
 const blank=await changePages(original,1,'blank')
 assert.equal(blank.index,2)
 const moved=await changePages(blank.file,2,'up')
 assert.deepEqual(await pages(moved.file),[[400,700,0],[300,600,0],[600,300,90]])
 assert.deepEqual(await pages(original),[[400,700,0],[600,300,90]])
 const duplicate=await changePages(moved.file,0,'duplicate')
 const rotated=await changePages(duplicate.file,1,'rotate')
 const removed=await changePages(rotated.file,0,'delete')
 assert.deepEqual(await pages(removed.file),[[400,700,90],[300,600,0],[600,300,90]])
 const merged=await changePages(removed.file,0,'merge',[original])
 assert.equal(merged.index,3)
 assert.equal((await pages(merged.file)).length,5)
})

test('Crop only specified pages in visible orientation and protect the last page',async()=>{
 const source=await sample()
 const out=await changePages(source,1,'crop',{box:{l:.1,t:.2,r:.8,b:.9},width:229,height:391,pages:[1]})
 assert.deepEqual(await pages(out.file),[[400,700,0],[391,229,90]])
 const last=await changePages(out.file,1,'delete')
 await assert.rejects(changePages(last.file,0,'delete'),/at least one page/)
})

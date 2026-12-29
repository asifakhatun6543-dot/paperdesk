import test from 'node:test'
import assert from 'node:assert/strict'
import {mailDraft,invitation} from '../dist/delivery.js'
import {areaKeys} from '../dist/area-select.js'

test('Area editing keeps each intersecting cell once and skips adjacent row slivers',()=>{
 const cells=['A1','B1','A2','B2'].map((key,i)=>({key,x:i%2*120,y:i<2?0:30,w:120,h:30}))
 cells.push({...cells[0],h:12})
 assert.deepEqual(areaKeys(cells,{x:4,y:0,w:228,h:32}),['A1','B1'])
 assert.deepEqual(areaKeys(cells,{x:4,y:0,w:228,h:59}),['A1','B1','A2','B2'])
 assert.deepEqual(areaKeys(cells,{x:7,y:38,w:5,h:4}),['A2'])
})
test('Request links accept only a mode and an exact attachment digest',()=>{
 const hash='bacd'.repeat(16)
 assert.deepEqual(invitation('#pwl=fill.'+hash),{mode:'fill',digest:hash})
 assert.deepEqual(invitation('#pwl=sign.'+hash),{mode:'sign',digest:hash})
 for(const value of ['fill.','sign.xyz','sign.'+hash+'0','fill.https://example.org','email.'+hash])assert.equal(invitation('#pwl='+value),null)
})
test('Draft preserves binary attachment, Unicode message and recipient without injecting headers',async()=>{
 const data=Buffer.alloc(57*4096+17,254)
 const file=new File([data],'sample".pdf',{type:'application/pdf'})
 const note='Please sign — ধন্যবাদ\n'+'a'.repeat(240)
 const draft=await mailDraft(file,'person@example.com','Hello\r\nBcc: other@example.com',note)
 const text=await draft.text()
 assert.match(text,/^X-Unsent: 1\r\nTo: person@example\.com\r\n/)
 assert.ok(!text.includes('\nBcc:'))
 assert.ok(text.includes('filename="sample_.pdf"'))
 const parts=text.split(/--pwl-[0-9a-f-]+\r\n/)
 assert.equal(Buffer.from(parts[1].split('\r\n\r\n')[1],'base64').toString(),note)
 assert.deepEqual(Buffer.from(parts[2].split('\r\n\r\n')[1].split('\r\n--')[0],'base64'),data)
})

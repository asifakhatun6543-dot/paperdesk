import test from 'node:test'
import assert from 'node:assert/strict'
import {editorProgress} from '../dist/desktop-editor.js'

function fixture(t){
 const original=globalThis.document
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
 const card={isConnected:false,setAttribute(){},remove(){this.isConnected=false}}
 globalThis.document={createElement:()=>card}
 const frame={isConnected:true,append(el){assert.equal(el.isConnected,false);el.isConnected=true}}
 const root={querySelector(selector){
  assert.equal(selector,'.canvasFrame')
  return frame.isConnected?frame:null
 }}
 return {progress:editorProgress(root),card,frame}
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,340))

test('No status on the file picker, after leaving the workspace, or for fast operations',async t=>{
 const {progress,card,frame}=fixture(t)
 frame.isConnected=false
 const outside=progress.start()
 frame.isConnected=true
 await progress.run(async()=>{})
 await settle()
 assert.equal(card.isConnected,false)
 outside()
 const close=progress.start()
 frame.isConnected=false
 await settle()
 assert.equal(card.isConnected,false)
 close()
})

test('Overlapping long jobs show one status in the canvas and release it promptly',async t=>{
 const {progress,card}=fixture(t)
 const first=progress.start(),second=progress.start()
 assert.equal(card.isConnected,false)
 await settle()
 assert.ok(card.isConnected)
 assert.match(card.innerHTML,/Working on it…/)
 first()
 assert.ok(card.isConnected)
 second()
 assert.equal(card.isConnected,false)
})

test('Failed work, reopening another document and late callbacks cannot leave a popup',async t=>{
 const {progress,card}=fixture(t)
 const stale=progress.start()
 progress.reset()
 const finish=progress.start()
 stale()
 await settle()
 assert.ok(card.isConnected)
 finish()
 await assert.rejects(progress.run(async()=>{throw Error('unreadable page')}),/unreadable page/)
 await settle()
 assert.equal(card.isConnected,false)
})

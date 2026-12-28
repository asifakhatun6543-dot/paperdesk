import test from 'node:test'
import assert from 'node:assert/strict'
import {editorProgress} from '../dist/desktop-editor.js'

function fixture(t){
 const original=globalThis.document
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
 const card={isConnected:false,setAttribute(){},remove(){this.isConnected=false}}
 globalThis.document={createElement:()=>card}
 const root={append(el){assert.equal(el.isConnected,false);el.isConnected=true}}
 return {progress:editorProgress(root),card}
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,380))

test('A slow page and overlapping navigation keep one status until both finish',async t=>{
 const {progress,card}=fixture(t)
 assert.equal(card.isConnected,false)
 const page=progress.start(),scroll=progress.start()
 assert.ok(card.isConnected)
 assert.match(card.innerHTML,/Working on it…/)
 scroll()
 await settle()
 assert.ok(card.isConnected)
 page()
 await settle()
 assert.equal(card.isConnected,false)
})

test('Failed work, reopening another document and late callbacks cannot leave a popup',async t=>{
 const {progress,card}=fixture(t)
 const stale=progress.start()
 progress.reset()
 assert.equal(card.isConnected,false)
 const finish=progress.start()
 stale()
 assert.ok(card.isConnected)
 finish()
 await assert.rejects(progress.run(async()=>{throw Error('unreadable page')}),/unreadable page/)
 await settle()
 assert.equal(card.isConnected,false)
})

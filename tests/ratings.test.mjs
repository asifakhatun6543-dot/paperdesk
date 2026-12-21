import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import worker from '../services/ratings.js'

test('Shared rating count is per tool and browser, with no public comment reads',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync(new URL('../services/ratings.sql',import.meta.url),'utf8'))
 const DB={
  prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args),execute:()=>({results:db.prepare(sql).all(...args)})})}),
  batch:jobs=>jobs.map(job=>job.execute())
 }
 const call=(body,tool='merge',origin='https://pdfwithlove.in')=>{
  const payload=body&&JSON.stringify(body)
  const headers={Origin:origin,'Content-Length':String(payload?.length||0)}
  return worker.fetch(new Request('https://ratings.invalid/v1/ratings/'+tool,{headers,method:body?'POST':'GET',body:payload}),{DB})
 }
 const input={voter:crypto.randomUUID(),stars:4,message:'Private words'}
 assert.deepEqual(await (await call()).json(),{count:0})
 for(const stars of [4,5])assert.deepEqual(await (await call({...input,stars})).json(),{count:1,saved:true})
 assert.deepEqual(await (await call({...input,voter:crypto.randomUUID()})).json(),{count:2,saved:true})
 assert.deepEqual(await (await call()).json(),{count:2})
 assert.deepEqual(await (await call(null,'split')).json(),{count:0})
 assert.equal((await call({...input,stars:6})).status,400)
 assert.equal((await call(input,'merge','https://other.invalid')).status,403)
 db.close()
})

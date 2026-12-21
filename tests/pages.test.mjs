import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {pages,questions} from '../scripts/pages.mjs'
import {quickLinks} from '../dist/search-meta.js'
const file=p=>new URL('../'+p,import.meta.url)
const read=p=>readFileSync(file(p),'utf8')
test('Legal, company and solution destinations exist as independent pages',()=>{
 const map=read('sitemap.xml'),home=read('index.html')
 for(const [slug,[group,title]] of Object.entries(pages)){
  const html=read(slug+'/index.html')
  assert.ok(html.includes('<h1>'+title.replaceAll('&','&amp;')+'</h1>'),slug)
  assert.ok(home.includes('href="/'+slug+'/"'))
  assert.ok(map.includes('<loc>https://pdfwithlove.in/'+slug+'/</loc>'))
  assert.ok(html.includes('rel="canonical" href="https://pdfwithlove.in/'+slug+'/"'))
  assert.ok(html.includes('src="/dist/photos/'+slug+'.jpg"'))
  if(group==='Legal'||group==='Solutions')assert.equal(html.match(/class="chapter"/g).length,5)
  for(const [,path] of html.matchAll(/(?:href|src)="\/([^"?#]*)"/g)){
   assert.ok(existsSync(file(path+(path.endsWith('/')||!path?'index.html':''))),slug+' missing '+path)
  }
 }
})
test('FAQ answers are accessible without scripts and contact stays separate',()=>{
 const html=read('faq/index.html'),count=Object.values(questions).flat().length
 assert.ok(count>20)
 assert.equal(html.match(/<details><summary>/g).length,count)
 assert.doesNotMatch(read('contact-us/index.html'),/http-equiv="refresh"|href="\/#contact"/)
 assert.match(read('contact-us/index.html'),/mailto:pdfwithlove@gmail.com/)
})
test('Popular tool links point directly to canonical pages',()=>{
 assert.ok(quickLinks.length>=6)
 for(const [key,title] of quickLinks){
  assert.ok(read('index.html').includes('href="/tools/'+key+'/">'+title+'</a>'))
  assert.ok(read('tools/'+key+'/index.html').includes('https://pdfwithlove.in/tools/'+key+'/'))
 }
})

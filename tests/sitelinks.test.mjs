import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {categoryPath} from '../dist/categories.js'
import {pages} from '../scripts/pages.mjs'

const read=path=>readFileSync(new URL('..'+path,import.meta.url),'utf8')
const {tools,groups}=JSON.parse(read('/dist/catalog.json'))
const origin='https://pdfwithlove.in'
const paths=['/','/tools/','/guides/',...Object.keys(pages).map(s=>'/'+s+'/'),
 ...groups.map(categoryPath),...tools.map(t=>'/tools/'+t.id+'/')]
const documents=new Map(paths.map(p=>[p,read(p+'index.html')]))
const schema=html=>[...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]))

test('Sitemap lists every canonical destination once, without workspace or helper URLs',()=>{
 const urls=[...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
 assert.equal(new Set(urls).size,urls.length)
 assert.deepEqual(urls.sort(),paths.map(path=>origin+path).sort())
 assert.ok(read('/robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'))
 for(const p of ['/404.html','/dist/sign.html','/dist/samples/sample.html'])
  assert.match(read(p),/name="robots" content="noindex"/)
 for(const [a,id] of [['htmltopdf','htmlpdf'],['pdftohtml','pdfhtml']])
  assert.ok(read('/'+a+'/index.html').includes('content="0;url=/tools/'+id+'/"'))
})

test('Search metadata, headings and structured data agree across the entire sitemap',()=>{
 const unique=[new Set(),new Set(),new Set()]
 for(const [path,html] of documents){
  assert.doesNotMatch(html,/name="robots" content="noindex"/)
  assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[origin+path])
  const patterns=[/<title>(.*?)<\/title>/g,/<meta name="description" content="([^"]*)"/g,/<h1[^>]*>(.*?)<\/h1>/g]
  patterns.forEach((pattern,i)=>{
   const matches=[...html.matchAll(pattern)]
   assert.equal(matches.length,1,path)
   const text=matches[0][1].replace(/<[^>]*>/g,'').trim().toLowerCase()
   assert.ok(text&&!unique[i].has(text),path+' '+text)
   unique[i].add(text)
  })
  const data=schema(html)
  for(const item of data)assert.equal(item['@context'],'https://schema.org')
  if(path==='/'){
   const site=data.find(d=>d['@type']==='WebSite'),org=data.find(d=>d['@type']==='Organization')
   assert.equal(site.publisher['@id'],org['@id'])
   for(const d of [site,org]){assert.equal(d.url,origin+'/');assert.equal(d.name,'PDFWITHLOVE')}
  }else{
   const crumbs=data.find(d=>d['@type']==='BreadcrumbList').itemListElement
   assert.equal(crumbs[0].item,origin+'/')
   assert.equal(crumbs.at(-1).item,origin+path)
   crumbs.forEach((c,i)=>{
    assert.equal(c.position,i+1)
    assert.equal(c['@type'],'ListItem')
    assert.ok(c.name&&c.item.startsWith(origin+'/')&&documents.has(c.item.slice(origin.length)))
   })
  }
 }
})

test('Crawlers can follow HTML links through categories to individual tools without JavaScript',()=>{
 const home=documents.get('/').match(/<main [^>]*>([\s\S]*?)<\/main>/)[1]
 for(const path of ['/tools/',...['pdfedit','docedit','compress','pdfdoc','scanpdf'].map(id=>'/tools/'+id+'/')])
  assert.ok(home.includes('href="'+path+'"'),path)
 for(const t of tools){
  const hub=categoryPath(t.group),path='/tools/'+t.id+'/'
  assert.ok(home.includes('href="'+hub+'"'))
  assert.ok(documents.get('/tools/').includes('href="'+hub+'"'))
  assert.ok(documents.get(hub).includes('href="'+path+'"'))
  assert.ok(documents.get(path).includes('href="'+hub+'"'))
 }
 const seen=new Set(['/'])
 for(const path of seen){
  const html=documents.get(path)
  for(const [,href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)){
   const url=new URL(href,origin+path)
   if(url.origin!==origin)continue
   assert.equal(url.search,'',href)
   const target=documents.get(url.pathname)
   assert.ok(target,path+' links to '+href)
   if(url.hash)assert.ok(target.includes('id="'+url.hash.slice(1)+'"'),path+' links to '+href)
   seen.add(url.pathname)
  }
 }
 assert.equal(seen.size,documents.size)
})

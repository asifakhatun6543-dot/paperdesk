import {readFileSync,writeFileSync} from 'node:fs'
import {extras} from '../dist/toolbox.js'
const file=new URL('../dist/catalog.json',import.meta.url)
const before=readFileSync(file,'utf8')
const catalog=JSON.parse(before)
catalog.tools=catalog.tools.filter(t=>!t.toolbox).concat(extras)
catalog.groups=[...new Set([...catalog.groups.slice(0,13),...extras.map(t=>t.group)])]
function extend(id,formats){
 const t=catalog.tools.find(x=>x.id===id)
 for(const format of formats)if(!t.accept.includes(format))t.accept.push(format)
}
extend('imgformat',['avif','gif'])
catalog.tools.find(t=>t.id==='imgformat').details='Convert JPG, PNG, BMP, WebP, AVIF or the first GIF frame to PNG, JPG or WebP in supported browsers.'
const pics=catalog.tools.find(t=>t.id==='pdfpics')
pics.title='PDF to PNG, JPG or WebP'
pics.details='Render all PDF pages to PNG, JPG or WebP files in a ZIP archive.'
const options=pics.fields.find(f=>f.name==='format').options
if(!options.includes('webp'))options.push('webp')
const removers=['photo','video'].map(kind=>{
 const video=kind==='video'
 return {id:kind+'-watermark-remover',group:'Media',title:(video?'Video':'Photo')+' watermark remover',
  accept:video?['mp4','webm','mov','m4v']:['png','jpg','jpeg','webp','avif','bmp'],
  out:video?'webm':'png',details:video?'Mark a fixed watermark on your own video. Preview the repair and export a WebM with sound.':'Brush over a watermark on your own photo. Rebuild the selected area from nearby pixels and save a PNG.',
  fields:[],many:false,need:'',editor:'',examples:null,samples:[video?'demo.webm':'sample.png'],
  action:video?'Remove & export WebM':'Remove & export PNG',symbol:video?'play':'image'}
})
catalog.tools=catalog.tools.filter(t=>!removers.some(r=>r.id===t.id))
catalog.tools.splice(catalog.tools.findIndex(t=>t.group==='Media'),0,...removers)
const ids=new Set()
for(const t of catalog.tools){
 if(ids.has(t.id)||!/^[a-z0-9-]{1,30}$/.test(t.id))throw Error('Check id '+t.id)
 ids.add(t.id)
}
const after=JSON.stringify(catalog)+'\n'
if(before!==after){
 if(process.argv.includes('--check'))throw Error('Refresh dist/catalog.json')
 writeFileSync(file,after)
}

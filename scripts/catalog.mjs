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
extend('docx2odt',['doc'])
extend('pptx2odp',['ppt'])
const tool=id=>catalog.tools.find(t=>t.id===id)
tool('docx2odt').details='Convert DOCX text, headings and table values or plain body text from Word 97–2003 DOC. Images and detailed formatting are omitted.'
tool('pptx2odp').details='Rebuild PPTX or PowerPoint 97–2003 PPT slides from text. Images, animation and layout are omitted.'
tool('nup').fields[0].options=['2','3','4','6','8']
tool('nup').details='Place 2, 3, 4, 6 or 8 pages on each sheet. Use upright pages. Interactive elements are omitted.'
const num=(name,label,value,low,high)=>({kind:'number',name,label,value,low,high})
const pick=(name,label,...options)=>({kind:'select',name,label,value:options[0],options})
const raster=' Selected pages become images. Keep the original for searchable text.'
catalog.tools=catalog.tools.filter(t=>!t.pdfKit)
function add(id,title,symbol,details,settings,out='pdf'){
 const visual=out==='pdf',group=visual?'PDF editing':'Convert'
 const fields=[{name:'pages',label:'Pages · all or 1,3-5',kind:'text',value:'all'},...settings]
 catalog.tools.splice(catalog.tools.findLastIndex(t=>t.group===group)+1,0,{group,id,title,accept:['pdf'],out,details,fields,many:false,need:'',editor:'',examples:null,samples:['sample.pdf'],symbol,pdfKit:visual?'visual':'text'})
}
add('pdf-background-remover','PDF Background Remover','clean','Whiten plain paper backgrounds and check faint ink in the preview.'+raster,[
 pick('paperTone','Background','Auto','Light','Dark'),num('threshold','White threshold',195,50,255),pick('ink','Colored marks','Keep color','Process all')])
add('pdf-brightness-contrast','PDF Brightness & Contrast','sun','Adjust light and contrast on scanned pages.'+raster,[num('brightness','Brightness (%)',10,-100,100),num('contrast','Contrast (%)',10,-95,95)])
add('pdf-border-maker','PDF Border Maker','rect','Draw a frame inside the page without flattening the text. There are 72 points per inch.',[
 {kind:'color',name:'color',label:'Line color',value:'#243757'},num('weight','Thickness (pt)',2,1,50),num('inset','Inset (pt)',18,0,200)])
add('mirror-pdf','Mirror PDF','mirror','Reflect page contents horizontally or vertically.'+raster,[pick('axis','Direction','Left to right','Top to bottom')])
add('pdf-email-extractor','PDF Email Extractor','list','Review unique email addresses from selectable PDF text. For scanned documents, run OCR first.',[pick('format','Save as','TXT','CSV')],'txt')
add('pdf-to-srt','PDF to SRT','text','Review captions from a text PDF. Untimed scripts receive estimated cue times. For scanned pages, run OCR first.',[num('seconds','Seconds per untimed cue',4,1,60)],'srt')
catalog.tools=catalog.tools.filter(t=>t.id!=='extract-signature')
catalog.tools.splice(catalog.tools.findLastIndex(t=>t.group==='PDF editing')+1,0,{
 id:'extract-signature',title:'Copy & Extract Signature',group:'PDF editing',symbol:'pen',
 details:'Select your handwritten signature in a PDF, photo, Word document, slide or spreadsheet. Copy it or save it as a transparent PNG. This extracts visible ink only.',
 accept:['pdf','png','jpg','jpeg','webp','bmp','avif','docx','pptx','xlsx'],fields:[],out:'png',many:false,
 action:'Save signature PNG',samples:['sample.pdf'],editor:'',need:'',examples:null
})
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

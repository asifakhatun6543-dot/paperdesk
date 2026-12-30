import {categoryPath} from './categories.js?v=2eb3df3debde'
import {feedback} from './feedback.js?v=05b496a451d2'
import {languages,language,setLanguage,translateUI} from './language.js?v=1f2d0ccb2541'
import {ic,toolIcon} from './icons.js?v=1c8dc6a13f21'

export const badge=(t,groups)=>toolIcon(t,groups.indexOf(t.group),ic)
// All links stay searchable and keyboard reachable. Build the detailed SVG
// badges only as they approach the viewport, including inside the menus.
const pendingBadges=new WeakMap()
const badgeObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const {isIntersecting,target} of entries){
  if(!isIntersecting)continue
  badgeObserver.unobserve(target)
  const paint=pendingBadges.get(target)
  pendingBadges.delete(target)
  if(target.isConnected)paint?.(target)
 }
},{rootMargin:'700px 0px'}):null
export function paintNearby(nodes,paint){
 for(const node of nodes){
  if(!badgeObserver){paint(node);continue}
  pendingBadges.set(node,paint)
  badgeObserver.observe(node)
 }
}
export function forgetBadges(parent){
 if(!badgeObserver)return
 for(const node of parent.querySelectorAll('[data-lazy-badge]')){
  badgeObserver.unobserve(node);pendingBadges.delete(node)
 }
}
const buckets=(items,key)=>{
 const sets=new Map()
 for(const t of items){
  const name=key(t)
  if(!sets.has(name))sets.set(name,[])
  sets.get(name).push(t)
 }
 return [...sets]
}
function conversion(t){
 if(t.id==='ocr'||t.id==='searchpdf'||t.id==='scanpdf')return 'Scan & OCR'
 if(t.out==='pdf')return 'Convert to PDF'
 if(t.accept[0]==='pdf')return 'Convert from PDF'
 if(t.accept.includes('html')||t.out==='html')return 'Web & media'
 return 'Office & text'
}
export function navigation(catalog,features,groups,esc){
 const header=document.querySelector('.stage header')
 const menu=(name,html,kind)=>`<details class="${kind}"><summary>${name}</summary><div class="fly">${html}</div></details>`
 const buttons=(items,lazy=false)=>items.map(t=>`<a href="/tools/${t.id}/" data-open="${t.id}">${lazy?'<span class="menuBadge" aria-hidden="true"></span>':badge(t,groups)}<span>${esc(t.title)}</span></a>`).join('')
 const block=([name,list],lazy)=>`<section><h3>${esc(name)}</h3>${buttons(list,lazy)}</section>`
 const all=buckets(catalog,t=>t.group==='Convert'?conversion(t):t.group)
 const convert=buckets(catalog.filter(t=>t.group==='Convert'||/2pdf$/.test(t.id)),conversion)
 // Keep each category with its heading, even on short desktop screens.
 const columns=(sections,lazy=false)=>{
  const lanes=Array.from({length:5},()=>({weight:0,html:''}))
  for(const section of sections){
   const lane=lanes.reduce((a,b)=>a.weight<=b.weight?a:b)
   lane.weight+=section[1].length+1
   lane.html+=block(section,lazy)
  }
  return lanes.map(l=>'<div>'+l.html+'</div>').join('')
 }
 const editors=catalog.filter(t=>features.includes(t.id))
 const quick=['Home','Favorites','History'].map(g=>`<button data-nav="${g}">${g}</button>`).join('')
 const directory=new URL('../tools/',import.meta.url).pathname
 header.insertAdjacentHTML('afterbegin',`<nav class="wide mainnav" aria-label="Document tools"><a href="/" class="brand" data-nav="Home"><img src="${new URL('mark.svg',import.meta.url)}" width="33" alt="">PDFWITHLOVE</a><a href="/tools/compress/" data-open="compress" aria-label="Compress PDF">Compress</a>
 ${menu('Editor',buttons(editors),'editmenu')}
 ${menu('Convert tools',columns(convert,true),'convertmenu')}
 ${menu('Media tools',buttons(catalog.filter(t=>t.group==='Media'),true),'mediaMenu')}
 ${menu('All tools',`<div class="menuhead"><a href="${directory}">View all ${catalog.length} tools ↗</a><span>Browse by category</span>${['Developer','QR codes'].map(name=>`<a href="${categoryPath(name)}">${name} ↗</a>`).join('')}</div>`+'<template></template>','allmenu')}</nav>`)
 // Keep the full directory on /tools/. Expand the large interactive menu on demand.
 const byId=new Map(catalog.map(t=>[t.id,t]))
 const paintMenu=menu=>paintNearby(menu.querySelectorAll('.menuBadge'),el=>{
  el.outerHTML=badge(byId.get(el.parentElement.dataset.open),groups)
 })
 paintMenu(header)
 const allMenu=header.querySelector('.allmenu')
 allMenu.addEventListener('toggle',()=>{
  const slot=allMenu.querySelector('template')
  if(!allMenu.open||!slot)return
  slot.outerHTML=columns(all,true)
  paintMenu(allMenu)
  translateUI(allMenu)
 })
 const menuLang=`<details class="locale" id="langTop"><summary aria-label="Language">${ic('globe',17)}<span></span><i></i></summary><div class="localePanel" role="group" aria-label="Language">${Object.entries(languages).map(([code,name])=>`<button lang="${code}" data-locale="${code}"><i>✓</i><bdi>${name}</bdi></button>`).join('')}</div></details>`
 header.insertAdjacentHTML('beforeend',menuLang+`<nav class="wide apps">${menu('<span class="dots" aria-label="Quick links"></span>',quick+'<a href="'+directory+'">All tools ↗</a>'+buttons(catalog.filter(t=>['qrcode','jsonformat'].includes(t.id)))+buttons(editors),'quickmenu')}</nav>`)
 const lang=document.getElementById('langTop')
 const summary=lang.querySelector('summary')
 const sync=()=>{
  summary.querySelector('span').textContent=languages[language()]
  for(const b of lang.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.locale===language())
 }
 sync()
 lang.addEventListener('click',e=>{
  const choice=e.target.closest('button')
  if(!choice)return
  setLanguage(choice.dataset.locale)
  lang.open=false
  summary.focus({preventScroll:true})
 })
 lang.addEventListener('toggle',()=>{
  if(lang.open){
   const active=lang.querySelector('[aria-pressed=true]')
   active.parentElement.scrollTop=Math.max(0,active.offsetTop-150)
  }
 })
 lang.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  const choices=Array.from(lang.querySelectorAll('button'))
  const index=choices.indexOf(document.activeElement)
  lang.open=true
  const next=index<0?lang.querySelector('[aria-pressed=true]'):choices[(index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length]
  next.focus()
 })
 document.addEventListener('paperdesk-language',sync)

 const menus=header.querySelectorAll('details')
 document.addEventListener('click',e=>menus.forEach(m=>{if(m.open&&!m.querySelector('summary').contains(e.target))m.open=false}))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>{if(m.open)m.querySelector('summary').focus();m.open=false})})
 translateUI()
}
export function guide(t,catalog,esc,links=false){
 const groups=[...new Set(catalog.map(x=>x.group))]
 const input=t.folder?'folder':t.accept.includes('*')?'local files':t.accept.join(', ').toUpperCase(),out=t.editor?.toUpperCase()||({format:'image'}[t.out]||t.out||'original format').toUpperCase()
 const related=catalog.filter(x=>x.id!==t.id).map(x=>[x,5*(x.group===t.group)+3*x.accept.includes(t.out)+2*x.accept.some(a=>t.accept.includes(a))]).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const tips={
  'photo-watermark-remover':'Mark the logo and its shadow using the brush or rectangle. Compare the preview with your original, then export a PNG.',
  'video-watermark-remover':'Select a fixed area. Scrub through the preview before exporting. Keep the tab visible while the WebM records.',
  ocr:'Scanning starts automatically. Check the recognized English text before downloading it.',
  searchpdf:'Scanning starts automatically. Review the searchable PDF before saving.',
  merge:'Use the arrows to put the files in the right order. Choose Create PDF.',
  compress:'Choose a size or enter a custom KB, MB or GB limit. Check the actual result and the readability of small text.',
  compact:'Pick a target to check whether lossless PDF compression meets your file size limit.',
  officezip:'Select Auto to repack only. A size target allows extra compression of embedded JPEG and PNG images.',
  jpgsmall:'Choose a target or enter a custom limit. Check the JPEG dimensions and quality before saving.',
  docx2pdf:'Create the PDF, then click a dashed text box in the preview to edit it in the PDF editor.',
  pptx2pdf:'Create the PDF. Choose a slide in the preview and click outlined text to edit it in the PDF editor.',
  split:'Set the number of pages per file, then create a ZIP archive.',
  pdfedit:'Click text to edit it or choose Erase and select the text. Scanned pages are recognized automatically. Use Select area for missed text.',
  pdfview:'Browse pages from the thumbnail rail, zoom to fit, search for text or copy page text.',
  docedit:'Click text, type and press Enter. English text in pictures is scanned automatically. Use Select area for missed words.',
  docxview:'Scroll through the formatted document, search for words, copy text or switch to the Word editor.',
  sheetedit:'Choose a sheet and click a cell. Type a new value and press Enter. Formulas stay read-only.',
  xlsxview:'Switch worksheets from the sheet selector, search cells, or copy table values.',
  pptedit:'Click slide text, type and press Enter. Pictures are scanned automatically. Drag with Select area for missed text.',
  pptview:'Jump between slides with thumbnails or Prev/Next, search slide text or copy notes.',
 }
 const steps=t.id==='scanpdf'?[
  ['Photograph a page','Tap Open camera and allow camera access. Fit the whole page in the frame. Take a photo, check it, then choose Use photo or Retake. You can also choose existing photos.'],
  ['Arrange your pages','Repeat for additional pages. Use the arrows to move pages and rotate sideways photos. Choose the paper size and color mode.'],
  ['Create one PDF','Choose Create PDF to start the download. If your browser asks, confirm the save or use Download PDF below. For searchable text, open your saved copy in Scan to searchable PDF.']
 ]:[
  [input?'Choose '+(t.many?'your files':'a file'):'Enter your details',input?'Select '+input+' '+(t.many?'files':'from your device')+' or drag '+(t.many?'them':'it')+' into the upload area.':t.fields.length?'Replace the sample values with your own information.':'This tool needs no file or additional settings.'],
  [t.editor?'Make your edits':t.fields.length?'Adjust the settings':'Create the result',tips[t.id]||(t.action?'Choose '+t.action+' after checking your input. '+(t.out==='webm'?'Keep this tab visible until recording finishes.':'Review the result below.'):t.fields.length?'Check '+t.fields.slice(0,3).map(f=>f.label).join(', ')+', then create the result.':t.details+' Choose Create '+(t.out?out:'file')+'.')],
  ['Save a copy',t.group==='Convert'?'The download starts when the result is ready. You can also save it with the Download button.':'Download the '+out+' '+(t.out==='zip'?'archive and extract it to view your files.':'file and review it before closing the tab.')]
 ]
 const faq=[['What does '+t.title+' do?',t.details],['What can I use here?',input?input+'. '+(t.many?'Select multiple files as needed.':'Start with one file.'):t.fields.length?'Fill in '+t.fields.map(f=>f.label).join(', ')+'.':'Select '+t.action+' to start.'],['Can I work with large files?','There is no fixed upload size. Available memory, page count and document complexity affect what your browser can process.'],['How do I keep my result?',t.editor?'Download a new copy before leaving. Review scanned words and their reconstructed backgrounds. Original images may remain in Office files. Use a dedicated redaction tool for sensitive data.':'Save the '+out+' result before changing tools. Your original stays unchanged.']]
 const diagram=`<div class="demoArt" aria-hidden="true"><div class="mock"><div class="mockhead"><i></i><i></i><i></i><strong>${esc(t.title)}</strong></div><div class="mockbody"><div class="mockdoc">${badge(t,groups)}<b>${esc((t.accept[0]||'Input').toUpperCase())}</b><i></i><i></i></div><span>→</span><div class="mockdoc finished"><em>✓</em><b>${esc(out)}</b><i></i><i></i></div></div><div class="progress"></div></div></div>`
 const peer=x=>`<${links?'a href="/tools/'+x.id+'/"':'button data-open="'+x.id+'"'}>${badge(x,groups)}<span>${esc(x.title)}</span><b>↗</b></${links?'a':'button'}>`
 return `<section class="learn" data-nosnippet>${feedback(t.title,esc,t.id)}<div class="walk"><div><h2><span>How it works</span> · ${esc(t.title)}</h2><div class="steps">${steps.map(([name,s],i)=>`<article><b>${i+1}</b><div><strong>${esc(name)}</strong><p>${esc(s)}</p></div></article>`).join('')}</div></div>${diagram}</div><h2>Related tools</h2><div class="peers">${related.map(([x])=>peer(x)).join('')}</div><div class="questions"><h2>${esc(t.title)} · FAQ</h2>${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div><div class="gratitude"><span aria-hidden="true">♡</span><p>Thank you for choosing PDFWITHLOVE.</p><small>We hope ${esc(t.title)} made your day a little easier.</small></div></section>`
}

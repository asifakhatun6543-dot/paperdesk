import {feedback} from './feedback.js?v=343b9fa0c786'
import {language,setLanguage,translateUI} from './language.js?v=db7f2918c118'
import {ic,toolIcon} from './icons.js?v=cc3122d00c05'

export const badge=(t,groups)=>toolIcon(t,groups.indexOf(t.group),ic)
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
 if(t.id==='ocr'||t.id==='searchpdf')return 'Scan & OCR'
 if(t.out==='pdf')return 'Convert to PDF'
 if(t.accept[0]==='pdf')return 'Convert from PDF'
 if(t.id==='video'||t.accept.includes('html')||t.out==='html')return 'Web & media'
 return 'Office & text'
}
export function navigation(catalog,features,groups,esc){
 const header=document.querySelector('.stage header')
 const menu=(name,html,kind)=>`<details class="${kind}"><summary>${name}</summary><div class="fly">${html}</div></details>`
 const buttons=items=>items.map(t=>`<button data-open="${t.id}">${badge(t,groups)}<span>${esc(t.title)}</span></button>`).join('')
 const block=([name,list])=>`<section><h3>${esc(name)}</h3>${buttons(list)}</section>`
 const all=buckets(catalog,t=>t.group==='Convert'?conversion(t):t.group)
 const convert=buckets(catalog.filter(t=>t.group==='Convert'||/2pdf$/.test(t.id)),conversion)
 // Keep each category with its heading, even on short desktop screens.
 const columns=sections=>{
  const lanes=Array.from({length:5},()=>({weight:0,html:''}))
  for(const section of sections){
   const lane=lanes.reduce((a,b)=>a.weight<=b.weight?a:b)
   lane.weight+=section[1].length+1
   lane.html+=block(section)
  }
  return lanes.map(l=>'<div>'+l.html+'</div>').join('')
 }
 const editors=catalog.filter(t=>features.includes(t.id))
 const quick=['Home','Favorites','History'].map(g=>`<button data-nav="${g}">${g}</button>`).join('')
 const directory=new URL('../tools/',import.meta.url).pathname
 header.insertAdjacentHTML('afterbegin',`<nav class="wide mainnav" aria-label="Document tools"><button class="brand" data-nav="Home"><img src="${new URL('mark.svg',import.meta.url)}" width="33" alt="">PDFWITHLOVE</button><button data-open="compress">Compress</button>
 ${menu('Editor',buttons(editors),'editmenu')}
 ${menu('Convert tools',columns(convert),'convertmenu')}
 ${menu('All tools',`<div class="menuhead"><a href="${directory}">View all ${catalog.length} tools ↗</a><span>Browse by category</span></div>`+columns(all),'allmenu')}</nav>`)
 header.insertAdjacentHTML('beforeend',`<select id="langTop" aria-label="Language"><option value="en">English</option><option value="hi">हिन्दी</option><option value="as">অসমীয়া</option></select><nav class="wide apps">${menu('<span class="dots" aria-label="Quick links"></span>',quick+'<a href="'+directory+'">All tools ↗</a>'+buttons(editors),'quickmenu')}</nav>`)
 const lang=document.getElementById('langTop')
 lang.value=language();lang.onchange=()=>setLanguage(lang.value)
 document.addEventListener('paperdesk-language',()=>{lang.value=language()})
 const menus=header.querySelectorAll('details')
 document.addEventListener('click',e=>menus.forEach(m=>{if(!m.querySelector('summary').contains(e.target))m.open=false}))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>{if(m.open)m.querySelector('summary').focus();m.open=false})})
 translateUI()
}
export function guide(t,catalog,esc,links=false){
 const groups=[...new Set(catalog.map(x=>x.group))]
 const input=t.accept.join(', ').toUpperCase(),out=t.editor?.toUpperCase()||({format:'image',video:'MP4 or WebM'}[t.out]||t.out||'original format').toUpperCase()
 const related=catalog.filter(x=>x.id!==t.id).map(x=>[x,5*(x.group===t.group)+3*x.accept.includes(t.out)+2*x.accept.some(a=>t.accept.includes(a))]).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const video=t.id==='video'
 const tips={
  merge:'Use the arrows to put the files in the right order. Choose Create PDF.',
  compress:'Choose a size or enter a custom KB, MB or GB limit. Check the actual result and the readability of small text.',
  compact:'Pick a target to check whether lossless PDF compression meets your file size limit.',
  officezip:'Select Auto to repack only. A size target allows extra compression of embedded JPEG and PNG images.',
  jpgsmall:'Choose a target or enter a custom limit. Check the JPEG dimensions and quality before saving.',
  docx2pdf:'Create the PDF, then click a dashed text box in the preview to edit it in the PDF editor.',
  pptx2pdf:'Create the PDF. Choose a slide in the preview and click outlined text to edit it in the PDF editor.',
  split:'Set the number of pages per file, then create a ZIP archive.',
  pdfedit:'Click text to edit it or choose Erase and select the text. On a scan, use Scan text or drag with Select area.',
  docedit:'Click text, type and press Enter. For pictures, choose Scan text for English or use Select area to mark a word manually.',
  sheetedit:'Choose a sheet and click a cell. Type a new value and press Enter. Formulas stay read-only.',
  pptedit:'Click slide text, type and press Enter. For a picture, use Scan text or drag around a word with Select area.',
  video:'Choose Fetch video. If you pasted a social post, use the official export link instead.'
 }
 const steps=[
  [input?'Choose '+(t.many?'your files':'a file'):video?'Paste the video link':'Enter your details',input?'Select '+input+' '+(t.many?'files':'from your device')+' or drag '+(t.many?'them':'it')+' into the upload area.':video?'Use a direct HTTPS link to a video you can download.':'Replace the sample values with your own information.'],
  [t.editor?'Make your edits':t.fields.length?'Adjust the settings':'Create the result',tips[t.id]||(t.fields.length?'Check '+t.fields.slice(0,3).map(f=>f.label).join(', ')+', then create the result.':t.details+' Choose Create '+(t.out?out:'file')+'.')],
  ['Save a copy','Download the '+out+' '+(t.out==='zip'?'archive and extract it to view your files.':'file and review it before closing the tab.')]
 ]
 const faq=[['What does '+t.title+' do?',t.details],['What can I use here?',input?input+'. '+(t.many?'Select multiple files as needed.':'Start with one file.'):video?'Browser-accessible MP4 and WebM files. Social posts use official export links.':'Fill in '+t.fields.map(f=>f.label).join(', ')+'.'],['Can I work with large files?', 'There is no fixed upload size. Available memory, page count and document complexity affect what your browser can process.'],['How do I keep my result?',t.editor?'Download a new copy before leaving. Review scanned words and their reconstructed backgrounds. Original images may remain in Office files. Use a dedicated redaction tool for sensitive data.':'Save the '+out+' result before changing tools. Your original stays unchanged.']]
 const diagram=`<div class="demoArt" aria-hidden="true"><div class="mock"><div class="mockhead"><i></i><i></i><i></i><strong>${esc(t.title)}</strong></div><div class="mockbody"><div class="mockdoc">${badge(t,groups)}<b>${esc((t.accept[0]||'Input').toUpperCase())}</b><i></i><i></i></div><span>→</span><div class="mockdoc finished"><em>✓</em><b>${esc(out)}</b><i></i><i></i></div></div><div class="progress"></div></div></div>`
 const peer=x=>`<${links?'a href="/tools/'+x.id+'/"':'button data-open="'+x.id+'"'}>${badge(x,groups)}<span>${esc(x.title)}</span><b>↗</b></${links?'a':'button'}>`
 return `<section class="learn" data-nosnippet>${feedback(t.title,esc,t.id)}<div class="walk"><div><h2><span>How it works</span> · ${esc(t.title)}</h2><div class="steps">${steps.map(([name,s],i)=>`<article><b>${i+1}</b><div><strong>${esc(name)}</strong><p>${esc(s)}</p></div></article>`).join('')}</div></div>${diagram}</div><h2>Related tools</h2><div class="peers">${related.map(([x])=>peer(x)).join('')}</div><div class="questions"><h2>${esc(t.title)} · FAQ</h2>${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div><div class="gratitude"><span aria-hidden="true">♡</span><p>Thank you for choosing PDFWITHLOVE.</p><small>We hope ${esc(t.title)} made your day a little easier.</small></div></section>`
}

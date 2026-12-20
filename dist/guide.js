import {language,setLanguage,translateUI} from './language.js?v=d5d6e852957b'
export function navigation(catalog,features,groups,esc){
 const header=document.querySelector('.stage header')
 const menu=(name,html)=>`<details><summary>${name}</summary><div class="fly">${html}</div></details>`
 const tools=items=>items.map(t=>`<button data-open="${t.id}">${esc(t.title)}</button>`).join('')
 const cats=items=>items.map(g=>`<button data-nav="${esc(g)}">${esc(g)}</button>`).join('')
 header.insertAdjacentHTML('afterbegin',`<nav class="wide"><button class="brand" data-nav="Home"><img src="./mark.svg" width="33" alt="">Paperdesk</button><button data-open="compress">Compress</button>${menu('Editor',tools(catalog.filter(t=>features.includes(t.id))))}${menu('Convert tools',tools(catalog.filter(t=>t.group==='Convert'||/2pdf$/.test(t.id))))}${menu('All tools',cats(['All tools',...groups]))}</nav>`)
 header.insertAdjacentHTML('beforeend',`<select id="langTop" aria-label="Language"><option value="en">English</option><option value="hi">हिन्दी</option><option value="as">অসমীয়া</option></select><nav class="wide apps">${menu('<span class="dots" aria-label="Quick links"></span>',cats(['Home','Favorites','History','All tools'])+tools(catalog.filter(t=>t.editor)))}</nav>`)
 const lang=document.getElementById('langTop')
 lang.value=language();lang.onchange=()=>setLanguage(lang.value)
 document.addEventListener('paperdesk-language',()=>{lang.value=language()})
 const menus=header.querySelectorAll('details')
 document.addEventListener('click',e=>menus.forEach(m=>{if(!m.querySelector('summary').contains(e.target))m.open=false}))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>m.open=false)})
 translateUI()
}
export function guide(t,catalog,esc){
 const input=t.accept.join(', ').toUpperCase(),out=t.editor?.toUpperCase()||({format:'image'}[t.out]||t.out||'result').toUpperCase()
 const related=catalog.filter(x=>x.id!==t.id).map(x=>[x,5*(x.group===t.group)+3*x.accept.includes(t.out)+2*x.accept.some(a=>t.accept.includes(a))]).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const steps=[input?'Choose '+(t.many?'files':'a file')+' · '+input:t.id==='video'?'Paste a direct HTTPS video URL':'Enter your information',t.editor?'Select an item or draw on the document. Apply your edits.':t.id==='video'?'Choose Fetch video to check the file and size.':t.fields.length?'Set '+t.fields.slice(0,3).map(f=>f.label).join(', ')+', then create the result.':t.details+' Select Create '+out+'.','Download '+out+' and check the result.']
 const icons=['M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5','M4 7h10m4 0h2M4 17h2m4 0h10M14 4v6h4V4zM6 14v6h4v-6z','M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4']
 const faq=[['What does '+t.title+' do?',t.details],['What can I use here?',input?input+' · Up to 30 MB total. '+(t.many?'Select multiple files as needed.':'Start with one file.'):t.id==='video'?'Browser-accessible MP4 and WebM files up to 100 MB. Social posts use official export links.':'Fill in '+t.fields.map(f=>f.label).join(', ')+'.'],['How do I keep my result?',t.editor?'Download a new copy before leaving. Marks are visual overlays, not secure redactions. Office positions can vary with document layout.':'Save the '+out+' result before changing tools. Your original stays unchanged.']]
 return `<section class="learn"><h2><span>How it works</span> · ${esc(t.title)}</h2><div class="steps">${steps.map((s,i)=>`<article><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg><b>0${i+1}</b><p>${esc(s)}</p></article>`).join('')}</div><h2>Related tools</h2><div class="peers">${related.map(([x])=>`<button data-open="${x.id}">${esc(x.title)} ↗</button>`).join('')}</div><h2>FAQ</h2>${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`
}

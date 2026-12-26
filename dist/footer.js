import {languages,language, setLanguage, tr} from './language.js?v=2070120c9ff1'
const footer=document.querySelector('.pd-footer')
const assets=new URL('.',import.meta.url)
const local=assets.pathname==='/'
const root=local?assets:new URL('../',assets)
const all=local?'?all=1':new URL('tools/',root).href
const groups=[
 ['Edit & organize','संपादन और व्यवस्था',['pdfedit','merge','split','rotate','compress']],
 ['Convert to PDF','PDF बनाएँ',['docx2pdf','pptx2pdf','xlsx2pdf','imgpdf','txtpdf','htmlpdf']],
 ['Convert from PDF','PDF से बदलें',['pdfdoc','pdfppt','pdfpics','pdftxt','pdfhtml']],
 ['Office & images','ऑफ़िस और चित्र',['docedit','pptedit','sheetedit','jpgsmall']]
]
const pen='M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4'
const photo='M3 4h18v16H3zM3 16l5-5 4 4 4-6 5 7M8 8h.1'
const text='M4 8V5h16v3M12 5v14m-4 0h8'
const word='M3 5l4 14 5-11 5 11 4-14'
const ppt='M6 20V4h7a5 5 0 0 1 0 10H6'
const sheet='M5 4l14 16M19 4L5 20'
const shrink='M3 9h6V3M9 9L3 3m18 12h-6v6m0-6 6 6'
const tools={
 qrcode:['QR code generator','QR कोड बनाएँ','violet','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 3v1'],
 jsonformat:['JSON formatter','JSON फ़ॉर्मेटर','orange','M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18'],
 htmlpdf:['HTML to PDF','HTML से PDF','orange','M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18'],
 pdfhtml:['PDF to HTML','PDF से HTML','violet','M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18'],
 pdfedit:['PDF editor','PDF एडिटर','rose',pen],
 merge:['Merge PDF','PDF जोड़ें','violet','M5 20v-4q0-3 7-6 7 3 7 6v4M12 10V3m-4 4 4-4 4 4'],
 split:['Split PDF','PDF बाँटें','violet','M12 21v-6L4 5m0 6V5h6M12 15l8-10m-6 0h6v6'],
 rotate:['Rotate pages','पन्ने घुमाएँ','violet','M20 9a8 8 0 1 0 0 6M20 3v6h-6'],
 compress:['Compress PDF','PDF का आकार घटाएँ','rose',shrink],
 docx2pdf:['Word to PDF','Word से PDF','blue',word],
 pptx2pdf:['PowerPoint to PDF','PowerPoint से PDF','orange',ppt],
 xlsx2pdf:['Excel to PDF','Excel से PDF','green',sheet],
 imgpdf:['Images to PDF','चित्र से PDF','gold',photo],
 txtpdf:['Text to PDF','टेक्स्ट से PDF','violet',text],
 pdfdoc:['PDF to Word','PDF से Word','blue',word],
 pdfppt:['PDF to PowerPoint','PDF से PowerPoint','orange',ppt],
 pdfpics:['PDF to JPG or PNG','PDF से JPG या PNG','gold',photo],
 pdftxt:['PDF to text','PDF से टेक्स्ट','violet',text],
 docedit:['Word editor','Word एडिटर','blue',pen],
 pptedit:['PowerPoint editor','PowerPoint एडिटर','orange','M3 4h18v12H3zM12 16v5m-4 0h8M9 8l5 2-5 2z'],
 sheetedit:['Excel cell editor','Excel सेल एडिटर','green','M3 4h18v16H3zM3 9h18M3 14h18M10 4v16'],
 jpgsmall:['Compress image','चित्र का आकार घटाएँ','gold',shrink]
}
function icon(path){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
}
function link(id){
 const [en,hi,tone,path]=tools[id]
 return `<a href="${local?root+'?tool='+id:new URL('tools/'+id+'/',root)}"><i class="pd-tile ${tone}">${icon(path)}</i>${tr(en,hi)}</a>`
}
const topics={
 'about-us':['About us','हमारे बारे में'],faq:['FAQ','अक्सर पूछे गए सवाल'],'contact-us':['Contact us','संपर्क करें'],
 students:['For students','विद्यार्थियों के लिए'],teachers:['For teachers','शिक्षकों के लिए'],business:['For business','व्यवसाय के लिए'],
 'office-teams':['For office teams','ऑफ़िस टीमों के लिए'],'non-profits':['For non-profits','गैर-लाभकारी संगठनों के लिए'],government:['For government','सरकार के लिए'],
 security:['Security','सुरक्षा'],'privacy-policy':['Privacy policy','गोपनीयता नीति'],
 'terms-and-conditions':['Terms & conditions','नियम और शर्तें'],'storage-policy':['Storage policy','स्टोरेज नीति']
}
function topicsFor(...ids){
 return ids.map(id=>`<a href="${new URL(id+'/',local?'https://pdfwithlove.in/':root)}">${tr(...topics[id])}</a>`).join('')
}
const topButton=document.createElement('button')
topButton.type='button'
topButton.className='toTop'
topButton.innerHTML=`<svg class="toTopRing" viewBox="0 0 40 40" aria-hidden="true"><circle class="ringTrack" cx="20" cy="20" r="17.5"/><circle class="ringFill" cx="20" cy="20" r="17.5"/></svg><svg class="toTopArrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l7-7 7 7M12 5v14"/></svg>`
document.body.append(topButton)
function updateTop(){
 const pane=document.querySelector('.workbench .startdesk')
 const working=document.body.classList.contains('working')
 const top=working?(pane?pane.scrollTop:0):window.scrollY
 const max=working?(pane?pane.scrollHeight-pane.clientHeight:0):(document.documentElement.scrollHeight-window.innerHeight)
 const pct=max>0?Math.max(0,Math.min(1,top/max)):0
 topButton.style.setProperty('--scroll-p',pct.toFixed(4))
 topButton.hidden=working?!pane||top<200:top<200
}
document.addEventListener('scroll',updateTop,{capture:true,passive:true})
new MutationObserver(updateTop).observe(document.body,{attributes:true,attributeFilter:['class'],childList:true})
updateTop()
topButton.onclick=()=>{
 const pane=document.querySelector('.workbench .startdesk')
 ;(pane||window).scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 ;(pane?.querySelector('button')||document.querySelector('header .brand, #brand, main a'))?.focus({preventScroll:true})
}
function render(){
 footer.lang=language()
 topButton.title=tr('Back to top','ऊपर जाएँ')
 topButton.setAttribute('aria-label',topButton.title)
 footer.innerHTML=`<div class="pd-wrap">
 <div class="pd-head"><a href="${root}" class="pd-name"><img width="36" height="36" src="${new URL('mark.svg',assets)}" alt="">PDFWITHLOVE</a>
 <a class="pd-all" href="${all}">${tr('All tools','सभी टूल')} ${icon('M5 12h14m-6-6 6 6-6 6')}</a></div>
 <div class="pd-links">${groups.map(([name,hindi,ids])=>`<section><h2>${tr(name,hindi)}</h2>${ids.map(link).join('')}</section>`).join('')}</div>
 <nav class="pd-extras" aria-label="More tools">${['qrcode','jsonformat'].map(link).join('')}${local?'':[['Media tools',10],['Developer',11],['QR codes',12]].map(([name,i])=>`<a href="${all}#group-${i}">${tr(name,name)} ↗</a>`).join('')}</nav>
 <div class="pd-links pd-info">
 <section><h2>${tr('Company','कंपनी')}</h2>${topicsFor('about-us','faq','contact-us')}</section>
 <section><h2>${tr('Solutions','समाधान')}</h2>${topicsFor('students','teachers','business','office-teams','non-profits','government')}</section>
 <section><h2>${tr('Legal','कानूनी जानकारी')}</h2>${topicsFor('security','privacy-policy','terms-and-conditions','storage-policy')}<a href="${new URL('assets/NOTICES.txt',assets)}">${tr('Open source licenses','ओपन सोर्स लाइसेंस')}</a></section>
 <section><h2><label for="pd-language">${tr('Language','भाषा')}</label></h2><div class="pd-select">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2')}<select id="pd-language">${Object.entries(languages).map(([code,name])=>`<option value="${code}" lang="${code}">${name}</option>`).join('')}</select></div></section>
 </div>
 <div class="pd-base"><p>“Thank you for choosing us — your trust means the world.”</p>
 <div>© ${new Date().getFullYear()} PWL <span>•</span> Made with love <svg aria-hidden="true" viewBox="0 0 28 38" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M14 9C3 3 12-1 14 3c3-4 11 0 0 6zM9 23l9-11c2-2 5 0 3 3l-4 5c2-1 4 0 4 2 2-1 4 1 3 3 3 1 2 4 0 6l-3 3c-3 3-9 3-12 0l-6-7c-2-3 1-5 3-3l4 3m2-8-3-5c-2-3 1-5 3-3l4 4m1 5-3 4m7-2-4 5m7-2-4 5"/></svg> for people</div>
 <small><b>RS7</b> PRIVATE LIMITED COMPANY</small></div></div>`
 const select=footer.querySelector('select')
 select.value=language()
 select.onchange=()=>{
  setLanguage(select.value)
  footer.querySelector('select').focus({preventScroll:true})
 }
 footer.querySelector('.pd-all').onclick=e=>{
  const b=document.querySelector('#nav [data-nav="All tools"]')
  if(b&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();b.click()}
 }
}
render()

document.addEventListener('paperdesk-language',render)

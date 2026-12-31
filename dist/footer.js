import {resourceLinks} from './resources.js?v=adca4da46874'
import {languages,language, setLanguage, tr} from './language.js?v=c25de8bdf02e'
const footer=document.querySelector('.pd-footer')
const assets=new URL('.',import.meta.url)
const local=assets.pathname==='/'
const root=local?assets:new URL('../',assets)
const all=local?'?all=1':new URL('tools/',root).href
const groups=[
 ['Edit & organize','संपादन और व्यवस्था',['pdfedit','merge','split','rotate','compress','extract','delete','order','crop','watermark']],
 ['Convert to PDF','PDF बनाएँ',['docx2pdf','pptx2pdf','xlsx2pdf','imgpdf','txtpdf','htmlpdf','odt2pdf','odp2pdf','docx2odt','odt2docx']],
 ['Convert from PDF','PDF से बदलें',['pdfdoc','pdfppt','pdfpics','pdftxt','pdfhtml','pdfview','docxview','pptview','xlsxview','doctables']],
 ['Office & images','ऑफ़िस और चित्र',['docedit','pptedit','sheetedit','jpgsmall','imgsize','imgcrop','imgformat','imgturn','scan','bg']],
 ['Scan & protect','स्कैन और सुरक्षा',['scanpdf','ocr','searchpdf','lock','unlock','redact','audit','wipe','unlink','strip']],
 ['Study & planning','पढ़ाई और योजना',['count','freq','cards','exam','average','attendance','plan','minutes','references','checklist']],
 ['Media & audio','मीडिया और ऑडियो',['frame','clip','mute','scalevideo','towav','cutwav','reversewav','gainwav','video-inspector','audio-inspector']],
 ['Developer & QR','डेवलपर और QR',['qrcode','qrwifi','qrcard','qrsvg','jsonformat','jsonmin','jsoncheck','base64','urlcode','jsformat']]
]
const pen='M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4'
const photo='M3 4h18v16H3zM3 16l5-5 4 4 4-6 5 7M8 8h.1'
const text='M4 8V5h16v3M12 5v14m-4 0h8'
const word='M3 5l4 14 5-11 5 11 4-14'
const ppt='M6 20V4h7a5 5 0 0 1 0 10H6'
const sheet='M5 4l14 16M19 4L5 20'
const shrink='M3 9h6V3M9 9L3 3m18 12h-6v6m0-6 6 6'
const code='M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18'
const padlock='M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
const list='M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1'
const calendar='M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2M14 14h2M7 17h2'
const tools={
 scanpdf:['Scan to PDF','स्कैन से PDF','blue',photo],
 ocr:['Image to text','चित्र से टेक्स्ट','blue','M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M8 8h8M12 8v8'],
 searchpdf:['Searchable PDF','खोजने योग्य PDF','violet','M20 20l-5-5M17 10A7 7 0 1 1 3 10a7 7 0 0 1 14 0Z'],
 lock:['Protect PDF','PDF लॉक करें','green',padlock],
 unlock:['Unlock PDF','PDF अनलॉक करें','blue','M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 14v3'],
 redact:['Redact PDF text','PDF टेक्स्ट छिपाएँ','rose','M4 5h16M4 10h16v4H4zM4 19h10'],
 audit:['Inspect PDF','PDF जाँचें','gold','M12 3l8 3v6q0 5-8 9-8-4-8-9V6zM8 12l3 3 5-6'],
 wipe:['Clear PDF metadata','PDF मेटाडेटा हटाएँ','orange','M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7'],
 unlink:['Remove PDF links','PDF लिंक हटाएँ','violet','M10 6l2-2a5 5 0 0 1 7 7l-2 2M14 18l-2 2a5 5 0 0 1-7-7l2-2M3 3l18 18'],
 detach:['Remove attachments','अटैचमेंट हटाएँ','blue','M19 11l-8 8a5 5 0 0 1-7-7l9-9a3 3 0 0 1 4 4l-9 9'],
 strip:['Clear photo metadata','फ़ोटो मेटाडेटा हटाएँ','green',photo],
 count:['Word counter','शब्द गिनें','blue',text],
 freq:['Keyword frequency','शब्द आवृत्ति','orange','M5 20V9M12 20V4M19 20v-7'],
 cards:['Make flashcards','फ़्लैशकार्ड बनाएँ','violet','M3 7h15v13H3zM6 4h15v13M7 11h7M7 15h4'],
 exam:['Practice test','अभ्यास परीक्षा','green',pen],
 average:['Weighted grades','भारित औसत','gold','M5 19L19 5M9 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0'],
 attendance:['Attendance planner','उपस्थिति योजना','blue',calendar],
 plan:['Revision schedule','पुनरावृत्ति योजना','violet',calendar],
 minutes:['Meeting tracker','बैठक के कार्य','orange',list],
 references:['Sort references','संदर्भ क्रम में लगाएँ','green',list],
 checklist:['Printable checklist','चेकलिस्ट बनाएँ','rose','M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9'],
 qrcode:['QR code generator','QR कोड बनाएँ','violet','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 3v1'],
 qrwifi:['Wi-Fi QR code','Wi-Fi QR कोड','violet','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 3v1'],
 qrcard:['Contact QR code','संपर्क QR कोड','violet','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 3v1'],
 qrsvg:['SVG QR code','SVG QR कोड','violet','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 3v1'],
 jsonformat:['JSON formatter','JSON फ़ॉर्मेटर','orange',code],
 jsonmin:['JSON minifier','JSON मिनिफ़ायर','orange',code],
 jsoncheck:['JSON validator','JSON वैलिडेटर','orange',code],
 base64:['Base64 text converter','Base64 टेक्स्ट','blue',code],
 urlcode:['URL encoder and decoder','URL एनकोडर','blue',code],
 jsformat:['JavaScript formatter','JS फ़ॉर्मेटर','gold',code],
 htmlpdf:['HTML to PDF','HTML से PDF','orange',code],
 pdfhtml:['PDF to HTML','PDF से HTML','violet',code],
 pdfedit:['PDF editor','PDF एडिटर','rose',pen],
 merge:['Merge PDF','PDF जोड़ें','violet','M5 20v-4q0-3 7-6 7 3 7 6v4M12 10V3m-4 4 4-4 4 4'],
 split:['Split PDF','PDF बाँटें','violet','M12 21v-6L4 5m0 6V5h6M12 15l8-10m-6 0h6v6'],
 rotate:['Rotate pages','पन्ने घुमाएँ','violet','M20 9a8 8 0 1 0 0 6M20 3v6h-6'],
 compress:['Compress PDF','PDF का आकार घटाएँ','rose',shrink],
 extract:['Extract pages','पन्ने निकालें','violet','M12 21v-6L4 5m0 6V5h6M12 15l8-10m-6 0h6v6'],
 delete:['Delete pages','पन्ने हटाएँ','rose','M4 7h16M9 7V4h6v3m-7 4v7m4-7v7m4-7v7'],
 order:['Reorder PDF','पन्ने क्रमबद्ध करें','violet','M4 6h16M4 12h16M4 18h16'],
 crop:['Crop PDF','PDF क्रॉप करें','gold','M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14'],
 watermark:['Watermark PDF','वॉटरमार्क PDF','blue',text],
 docx2pdf:['Word to PDF','Word से PDF','blue',word],
 pptx2pdf:['PowerPoint to PDF','PowerPoint से PDF','orange',ppt],
 xlsx2pdf:['Excel to PDF','Excel से PDF','green',sheet],
 imgpdf:['Images to PDF','चित्र से PDF','gold',photo],
 txtpdf:['Text to PDF','टेक्स्ट से PDF','violet',text],
 odt2pdf:['ODT to PDF','ODT से PDF','blue',word],
 odp2pdf:['ODP to PDF','ODP से PDF','orange',ppt],
 docx2odt:['Word to ODT','Word से ODT','blue',word],
 odt2docx:['ODT to Word','ODT से Word','blue',word],
 pdfdoc:['PDF to Word','PDF से Word','blue',word],
 pdfppt:['PDF to PowerPoint','PDF से PowerPoint','orange',ppt],
 pdfpics:['PDF to JPG or PNG','PDF से JPG या PNG','gold',photo],
 pdftxt:['PDF to text','PDF से टेक्स्ट','violet',text],
 pdfview:['PDF viewer','PDF व्यूअर','rose','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z'],
 docxview:['Word viewer','Word व्यूअर','blue','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z'],
 pptview:['PowerPoint viewer','PowerPoint व्यूअर','orange','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z'],
 xlsxview:['Excel viewer','Excel व्यूअर','green','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z'],
 doctables:['Word tables to CSV','Word तालिका से CSV','green',sheet],
 docedit:['Word editor','Word एडिटर','blue',pen],
 pptedit:['PowerPoint editor','PowerPoint एडिटर','orange','M3 4h18v12H3zM12 16v5m-4 0h8M9 8l5 2-5 2z'],
 sheetedit:['Excel cell editor','Excel सेल एडिटर','green','M3 4h18v16H3zM3 9h18M3 14h18M10 4v16'],
 jpgsmall:['Compress image','चित्र का आकार घटाएँ','gold',shrink],
 imgsize:['Resize image','चित्र आकार बदलें','gold',photo],
 imgcrop:['Crop image','चित्र क्रॉप करें','gold',photo],
 imgformat:['Convert image','चित्र बदलें','gold',photo],
 imgturn:['Rotate image','चित्र घुमाएँ','gold',photo],
 scan:['Clean document scan','स्कैन साफ़ करें','blue',photo],
 bg:['Replace transparency','पारदर्शिता बदलें','violet',photo],
 frame:['Video thumbnail','वीडियो थंबनेल','rose',photo],
 clip:['Trim video','वीडियो ट्रिम','orange','M4 6h16M4 12h16M4 18h16'],
 mute:['Mute video','वीडियो म्यूट','violet','M11 5L6 9H2v6h4l5 4V5z'],
 scalevideo:['Resize video','वीडियो आकार','blue',shrink],
 towav:['Extract audio to WAV','WAV निकालें','green','M9 18V5l12-2v13'],
 cutwav:['Trim audio','ऑडियो ट्रिम','green','M9 18V5l12-2v13'],
 reversewav:['Reverse audio','ऑडियो रिवर्स','gold','M9 18V5l12-2v13'],
 gainwav:['Audio volume changer','ऑडियो वॉल्यूम','orange','M9 18V5l12-2v13'],
 'video-inspector':['Video inspector','वीडियो इंस्पेक्टर','blue','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z'],
 'audio-inspector':['Audio inspector','ऑडियो इंस्पेक्टर','green','M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z']
}
function icon(path){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
}
function link(id){
 const [en,hi,tone,path]=tools[id]
 return `<a href="${local?root+'?tool='+id:new URL('tools/'+id+'/',root)}"><i class="pd-tile ${tone}">${icon(path)}</i>${tr(en,hi)}</a>`
}
const topics={
 blog:['Blog','ब्लॉग'],press:['Press','प्रेस'],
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
let topFrame=0
function updateTop(){
 topFrame=0
 const working=document.body.classList.contains('working')
 const pane=working&&document.querySelector('.workbench .startdesk')
 const top=working?(pane?pane.scrollTop:0):window.scrollY
 if(top<200){
  if(!topButton.hidden)topButton.hidden=true
  return
 }
 const max=pane?pane.scrollHeight-pane.clientHeight:document.documentElement.scrollHeight-window.innerHeight
 const pct=(max>0?Math.min(1,top/max):0).toFixed(3)
 if(topButton.style.getPropertyValue('--scroll-p')!==pct)topButton.style.setProperty('--scroll-p',pct)
 if(topButton.hidden)topButton.hidden=false
}
function scheduleTop(){
 if(!topFrame)topFrame=requestAnimationFrame(updateTop)
}
document.addEventListener('scroll',event=>{
 if(event.target===document||event.target.classList?.contains('startdesk'))scheduleTop()
},{capture:true,passive:true})
window.addEventListener('resize',scheduleTop,{passive:true})
new MutationObserver(scheduleTop).observe(document.body,{attributes:true,attributeFilter:['class'],childList:true})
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
 <div class="pd-links pd-info">
 <section><h2>${tr('Company','कंपनी')}</h2>${topicsFor('about-us','blog','press','faq','contact-us')}</section>
 <section><h2>${tr('Solutions','समाधान')}</h2>${topicsFor('students','teachers','business','office-teams','non-profits','government')}</section>
 <section><h2>${tr('Legal','कानूनी जानकारी')}</h2>${topicsFor('security','privacy-policy','terms-and-conditions','storage-policy')}<a href="${new URL('assets/NOTICES.txt',assets)}">${tr('Open source licenses','ओपन सोर्स लाइसेंस')}</a></section>
 <section class="pd-resources"><h2>${tr('Resources','संसाधन')}</h2>${resourceLinks(tr,local?'https://pdfwithlove.in':'')}</section>
 <section class="pd-language"><h2><label for="pd-language">${tr('Language','भाषा')}</label></h2><div class="pd-select">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2')}<select id="pd-language">${Object.entries(languages).map(([code,name])=>`<option value="${code}" lang="${code}">${name}</option>`).join('')}</select></div></section>
 </div>
 <div class="pd-base"><p>“Thank you for choosing us — your trust means the world.”</p>
 <div>© ${new Date().getFullYear()} PWL <span>•</span> Made with love <svg aria-hidden="true" viewBox="0 0 28 38" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M14 9C3 3 12-1 14 3c3-4 11 0 0 6zM9 23l9-11c2-2 5 0 3 3l-4 5c2-1 4 0 4 2 2-1 4 1 3 3 3 1 2 4 0 6l-3 3c-3 3-9 3-12 0l-6-7c-2-3 1-5 3-3l4 3m2-8-3-5c-2-3 1-5 3-3l4 4m1 5-3 4m7-2-4 5m7-2-4 5"/></svg> for people</div>
 <small><b>RS7</b> PRIVATE LIMITED COMPANY</small></div></div>`
 const resources=footer.querySelector('.pd-resources')
 const google=resources.querySelector('a[href*="google.com/preferences/favorites"]')
 google.textContent=tr('Find us in Google Favorites ↗','Google Favorites में खोजें ↗')
 const help=document.createElement('details')
 help.className='pd-save'
 const summary=document.createElement('summary')
 summary.textContent=tr('Bookmark this site','इस साइट को बुकमार्क करें')
 const instructions=document.createElement('p')
 instructions.textContent=tr('If Google doesn’t list PDFWITHLOVE, press Ctrl+D (Mac ⌘D) to bookmark this page. On mobile, open your browser menu or Share and choose Add bookmark.','अगर साइट Google में नहीं दिखती तो Ctrl+D (Mac ⌘D) दबाएँ। मोबाइल पर ब्राउज़र मेन्यू या शेयर में बुकमार्क जोड़ें चुनें।')
 const copy=document.createElement('button')
 copy.type='button'
 const title=tr('Copy website link','वेबसाइट लिंक कॉपी करें')
 copy.textContent=title
 copy.onclick=async()=>{
  const url='https://pdfwithlove.in/'
  try{
   await navigator.clipboard.writeText(url)
   copy.textContent=tr('Link copied','लिंक कॉपी हुआ')
   setTimeout(()=>copy.textContent=title,1800)
  }catch{
   const input=document.createElement('input')
   input.value=url;input.readOnly=true;input.setAttribute('aria-label',title)
   copy.replaceWith(input);input.select()
  }
 }
 help.append(summary,instructions,copy);resources.append(help)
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

import {language, setLanguage, tr} from './language.js?v=5d15d29cbd22'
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
 return `<a href="${root}?tool=${id}"><i class="pd-tile ${tone}">${icon(path)}</i>${tr(en,hi)}</a>`
}
const info={
 about:['About us','हमारे बारे में',()=>tr('PDFWITHLOVE brings PDF, Office and image tools together for students, teachers and office teams. Open a file or try a sample, then download a copy of your work.','PDFWITHLOVE दस्तावेज़ों के लिए एक कार्यक्षेत्र है। विद्यार्थी, शिक्षक और ऑफ़िस टीमें यहाँ PDF, Office फ़ाइलों और चित्रों पर काम कर सकते हैं। फ़ाइल खोलें या नमूना आज़माएँ और अपनी कॉपी डाउनलोड करें।')],
 privacy:['Privacy & storage','गोपनीयता और स्टोरेज',()=>tr('PDFWITHLOVE processes documents in your browser. Opening a page sends a web request to GitHub Pages, which may log your IP address. Search terms entered on the 404 page appear in the URL. Keep personal details out of search. Your language, theme, favorites and up to 200 recent actions are stored in this browser. History excludes file names and contents. Pause or clear it in History. Clearing site data also resets preferences.','PDFWITHLOVE आपके ब्राउज़र में दस्तावेज़ों पर काम करता है। पेज खोलने पर GitHub Pages को अनुरोध जाता है और वह आपका IP पता दर्ज कर सकता है। 404 पेज की खोज URL में दिखती है। खोज में निजी जानकारी न लिखें। भाषा, थीम, पसंदीदा टूल और हाल की 200 तक गतिविधियाँ इसी ब्राउज़र में रहती हैं। इतिहास में फ़ाइल के नाम या सामग्री नहीं रहती। इतिहास रोक या मिटा सकते हैं। साइट डेटा मिटाने से सेटिंग भी रीसेट होती हैं।')],
 usage:['Usage guidelines','उपयोग के निर्देश',()=>tr('Use files you have permission to edit. Keep your originals and review the exported copy. Conversion can change formatting, and edits can invalidate digital signatures. Check sensitive information carefully before sharing a document.','केवल उन फ़ाइलों को बदलें जिनकी अनुमति आपके पास है। मूल फ़ाइल सुरक्षित रखें और नई कॉपी जाँचें। रूप बदलने से फ़ॉर्मैट बदल सकता है और संपादन से डिजिटल हस्ताक्षर अमान्य हो सकते हैं। साझा करने से पहले संवेदनशील जानकारी जाँचें।')],
 faq:['FAQ','अक्सर पूछे गए सवाल',()=>[
 ['Where is my file?','मेरी फ़ाइल कहाँ है?','Use Download before leaving the tool. Check your browser’s Downloads list for the saved copy.','टूल छोड़ने से पहले डाउनलोड करें। कॉपी ब्राउज़र की डाउनलोड सूची में देखें।'],
 ['Can I edit again?','दोबारा संपादन कैसे करूँ?','In the workshop, apply a change and select another item. Undo and Redo work while the file stays open.','वर्कशॉप में बदलाव लागू करें और दूसरा आइटम चुनें। फ़ाइल खुली रहने तक आप बदलाव पीछे या आगे कर सकते हैं।'],
 ['Why did my layout change?','लेआउट क्यों बदला?','Complex Office layouts and fonts may change during conversion. Review the preview and keep the original.','रूपांतरण में जटिल Office लेआउट और फ़ॉन्ट बदल सकते हैं। प्रीव्यू जाँचें और मूल कॉपी रखें।'],
 ['How do I clear recent activity?','हाल की गतिविधियाँ कैसे हटाऊँ?','Open History below Favorites and select Clear history. Your downloaded copies stay on your device.','पसंदीदा के नीचे इतिहास खोलें और Clear history चुनें। डाउनलोड की गई कॉपी डिवाइस पर रहती हैं।']
 ].map(([q,h,a,b])=>`<details><summary>${tr(q,h)}</summary><p>${tr(a,b)}</p></details>`).join('')],
 students:['For students','विद्यार्थियों के लिए',()=>tr('Turn photos of notes into one PDF, combine chapters or reduce the file size for submission.','नोट्स की तस्वीरों से PDF बनाएँ, अध्याय जोड़ें या जमा करने के लिए फ़ाइल का आकार घटाएँ।'),['imgpdf','merge','compress']],
 office:['For office teams','ऑफ़िस टीमों के लिए',()=>tr('Prepare a report, convert a spreadsheet or export a presentation for review.','रिपोर्ट तैयार करें, स्प्रेडशीट बदलें या समीक्षा के लिए प्रेज़ेंटेशन एक्सपोर्ट करें।'),['docx2pdf','xlsx2pdf','pptx2pdf']],
 teachers:['For teachers','शिक्षकों के लिए',()=>tr('Create handouts, split worksheets and edit lesson slides.','हैंडआउट बनाएँ, वर्कशीट बाँटें और पाठ की स्लाइड बदलें।'),['pdfedit','split','pptedit']]
}
const popup=document.createElement('dialog')
popup.className='pd-dialog'
popup.setAttribute('aria-labelledby','pd-topic')
document.body.append(popup)
function topics(...ids){
 return ids.map(id=>`<button type="button" data-topic="${id}">${tr(info[id][0],info[id][1])}</button>`).join('')
}
function render(){
 footer.lang=popup.lang=language()
 footer.innerHTML=`<div class="pd-wrap">
 <div class="pd-head"><a href="${root}" class="pd-name"><img width="36" height="36" src="${new URL('mark.svg',assets)}" alt="">PDFWITHLOVE</a>
 <a class="pd-all" href="${all}">${tr('All tools','सभी टूल')} ${icon('M5 12h14m-6-6 6 6-6 6')}</a></div>
 <div class="pd-links">${groups.map(([name,hindi,ids])=>`<section><h2>${tr(name,hindi)}</h2>${ids.map(link).join('')}</section>`).join('')}</div>
 <div class="pd-links pd-info">
 <section><h2>${tr('Company','कंपनी')}</h2>${topics('about','faq')}<a href="${root}#contact">${tr('Contact us','संपर्क करें')}</a></section>
 <section><h2>${tr('Solutions','समाधान')}</h2>${topics('students','teachers','office')}</section>
 <section><h2>${tr('Legal','कानूनी जानकारी')}</h2>${topics('privacy','usage')}<a href="${new URL('assets/NOTICES.txt',assets)}">${tr('Open source licenses','ओपन सोर्स लाइसेंस')}</a></section>
 <section><h2><label for="pd-language">${tr('Language','भाषा')}</label></h2><div class="pd-select">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2')}<select id="pd-language"><option value="en" lang="en">English</option><option value="hi" lang="hi">हिन्दी</option><option value="as" lang="as">অসমীয়া</option></select></div></section>
 </div>
 <div class="pd-base"><span>© ${new Date().getFullYear()} PDFWITHLOVE</span><span>${tr('Files are processed in your browser','फ़ाइलों पर काम आपके ब्राउज़र में होता है')}</span><a href="#top">${tr('Back to top','ऊपर जाएँ')} ↑</a></div></div>`
 const select=footer.querySelector('select')
 select.value=language()
 select.onchange=()=>{
  setLanguage(select.value)
  footer.querySelector('select').focus({preventScroll:true})
 }
 footer.querySelector('.pd-base a').onclick=e=>{
  e.preventDefault()
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  document.querySelector('header a, #brand, main a')?.focus({preventScroll:true})
 }
 footer.querySelector('.pd-all').onclick=e=>{
  const b=document.querySelector('#nav [data-nav="All tools"]')
  if(b&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();b.click()}
 }
}
footer.addEventListener('click',e=>{
 const button=e.target.closest('[data-topic]')
 if(!button)return
 const [en,hi,content,links=[]]=info[button.dataset.topic]
 popup.innerHTML=`<form method="dialog"><button aria-label="${tr('Close','बंद करें')}">×</button></form><h2 id="pd-topic">${tr(en,hi)}</h2><div>${content()}</div>${links.map(link).join('')}`
 popup.showModal()
})
render()

document.addEventListener('paperdesk-language',render)

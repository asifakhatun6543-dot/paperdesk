// Static text and artwork keep each example readable before JS starts.
const examples={
 guides:['How-to','guides','Scan a page, check the edges and save a PDF. Or search all the guides below.','Scan to PDF','/tools/scanpdf/',[
  ['Capture a page','Use your camera or choose a photo from your gallery.','camera','Study notes','Page captured'],
  ['Check the scan','Rotate the page and make sure all four corners are visible.','crop','Study notes','Edges checked'],
  ['Save a PDF','Choose your paper size and download the finished notes.','download','Study notes','Notes.pdf saved']]],
 'ilovepdf-alternative':['iLovePDF','alternative','Combine a résumé and a certificate into one application on your device.','Merge PDFs','/tools/merge/',[
  ['Choose both PDFs','Select your résumé and certificate from your device.','files','Résumé','2 files selected'],
  ['Set the page order','Put the résumé first so the reader sees your experience right away.','sort','Résumé','Order updated'],
  ['Save the application','Merge the files and check both pages before sending.','download','Application','2 pages merged']]],
 'smallpdf-alternative':['Smallpdf','alternative','Turn a PDF report into an editable Word document and check the result.','Convert PDF to Word','/tools/pdfdoc/',[
  ['Open your report','Start with a PDF that has selectable text.','files','Quarterly report','Report.pdf opened'],
  ['Choose editable text','Select paragraphs so you can revise the wording in Word.','text','Quarterly report','Text selected'],
  ['Check the draft','Open the DOCX and review line breaks, tables and numbers.','word','Quarterly report','Report.docx ready']]],
 'local-vs-cloud-tool-matrix':['Local vs cloud','tool matrix','Compare 12 tasks. Start with a signed form and decide where each step belongs.','Compare all tasks','#tasks',[
  ['Pick a task','Do you need to sign your own copy or collect signatures from others?','pen','Approval form','Form signed'],
  ['Compare options','A local copy works for one person. A shared review may need a cloud tool.','compare','Approval form','Options compared'],
  ['Choose a workflow','For your own signature, use PDF Editor and keep the signed file.','download','Approval form','Signed copy saved']]],
 'pdfwithlove-vs-cloud-tools':['PDFWITHLOVE vs','cloud tools','See how a proposal moves from a private draft to a shared review.','Compare by task','/local-vs-cloud-tool-matrix/',[
  ['Edit on your device','Open the proposal in PDF Editor and correct the wording.','text','Project proposal','Draft updated'],
  ['Keep a local copy','Save the edited PDF before closing the browser tab.','download','Project proposal','Proposal.pdf saved'],
  ['Share for review','Send a copy directly or use a shared workspace for ongoing feedback.','share','Project proposal','Ready to share']]]
}
const icons={
 files:'M8 3h8l5 5v10H8zM15 3v6h6M3 7v14h13',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 crop:'M6 3v15h15M3 6h15v15',sort:'M6 20V4L2 8M6 4l4 4m8-4v16l4-4m-4 4-4-4',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',word:'M3 5l4 14 5-11 5 11 4-14',
 pen:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',text:'M4 8V4h16v4M12 4v16m-4 0h8',
 compare:'M2 5h8v14H2zM14 5h8v14h-8z',share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 check:'M5 12l5 5L20 6',cloud:'M6 19a5 5 0 1 1 0-10 7 7 0 0 1 14 2 4 4 0 0 1-1 8z',
 arrow:'M3 12h17m-7-7 7 7-7 7',pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z'
}
export const walkIcon=name=>`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`
function slide([,,kind,name,done],i){
 const color=kind==='word'?'#1554da':'#e33547'
 const pair=kind==='sort'||kind==='files'&&name==='Résumé'
 const scan=kind==='camera'||kind==='crop'
 const accent='#094ff0'
 const art={
  pen:'<path class="rwInk" d="M125 250c-29 4 87-88 76-39s-90 78-44 43 89-44 64-18 37-14 38-6 16 9 42-4 46 2 76-12" stroke="#064ee8" stroke-width="4" fill="none"/>',
  text:'<rect x="80" y="156" width="323" height="37" rx="3" fill="#cfe3ff"/><text x="90" y="181" font-size="20">Our next steps for the project</text><path stroke="#1657ec" stroke-width="3" d="M395 156v36"/>',
  share:`<g transform="translate(98 186)">${['A','N','R'].map((t,k)=>`<circle cx="${32+k*53}" cy="32" r="32" fill="${['#2463de','#764dcd','#008875'][k]}" stroke="#fff" stroke-width="4"/><text x="${32+k*53}" y="41" text-anchor="middle" font-size="25" font-weight="700" fill="#fff">${t}</text>`).join('')}</g>`,
  compare:`<g transform="translate(81 145)">${['On device','Cloud'].map((t,k)=>`<g transform="translate(${k*188} 0)"><rect width="173" height="107" rx="12" fill="${k?'#f3f5fb':'#e5efff'}"/><g transform="translate(65 13) scale(1.7)" color="#1259e3">${walkIcon(k?'cloud':'pen')}</g><text x="86" y="86" font-size="21" text-anchor="middle" font-weight="650">${t}</text></g>`).join('')}</g>`
 }
 const paper=(title,number)=>`<rect width="525" height="340" rx="9" fill="white" stroke="#d8e1f1"/><rect x="44" y="38" width="38" height="26" rx="5" fill="${accent}"/><path d="M53 51h21m-10-8v16" stroke="#fff" stroke-width="3"/><text x="44" y="114" font-weight="760" font-size="40" letter-spacing="-1.5">${title}</text>
${[408,342,375,220].map((w,j)=>`<rect x="46" y="${142+j*36}" width="${w}" height="12" rx="6" fill="#c4d0e0"/>`).join('')}
${number?`<circle cx="459" cy="54" r="32" fill="#164eee"/><text x="459" y="67" text-anchor="middle" font-size="38" fill="white" font-weight="700">${number}</text>`:''}`
 return `<g class="rwScene" data-frame="${i}"${i?' style="display:none"':''}>
 <rect x="26" y="14" width="52" height="33" rx="7" fill="${color}"/><text x="52" y="37" fill="white" text-anchor="middle" font-weight="750" font-size="16">${kind==='word'?'DOCX':'PDF'}</text>
 <text x="93" y="39" font-weight="700" font-size="23">${name}.${kind==='word'?'docx':'pdf'}</text>
 ${[kind,'pen','download'].map((n,j)=>`<g transform="translate(${410+76*j} 10)"><rect width="54" height="40" rx="8" fill="${j===2?accent:j===0?'#dbe8ff':'#fff'}"/><g transform="translate(15 8)" color="${j===2?'white':accent}">${walkIcon(n)}</g></g>`).join('')}
 ${pair?[0,1].map(j=>`<g class="rwPage" transform="translate(${27+308*j} 119) scale(.53 .62)">${paper(j===(kind==='sort'?1:0)?'Certificate':'Résumé',j+1)}</g>`).join(''):
 `<g class="rwPage" transform="translate(58 83)">${paper(name)}${art[kind]?`<rect x="28" y="131" width="465" height="165" fill="white"/>${art[kind]}`:''}
${scan?`<path d="M20 60V20h40m405 0h40v40m0 190v40h-40m-405 0H20v-40" stroke="#1756f8" stroke-width="5" fill="none"/><rect class="rwScan" x="21" y="32" width="483" height="4" fill="#448cff"/>`:''}</g>`}
 <path d="M424 245l12 56 13-15 11 21 11-6-12-21 19-2Z" fill="#14224b" stroke="#fff" stroke-width="3" class="rwCursor"/>
 <g class="rwBadge"><rect x="356" y="322" width="309" height="65" rx="16" fill="white"/><circle cx="390" cy="354" r="18" fill="#139c54"/><g transform="translate(378 342)" color="white">${walkIcon('check')}</g><text x="421" y="362" font-size="22" font-weight="700">${done}</text></g>
 </g>`
}
export function resourceWalk(slug,search=''){
 const [start,end,summary,cta,href,steps]=examples[slug]
 return `<div class="resourceWalk"><h1>${start} <span>${end}</span></h1><p>${summary}</p>${search}
 <div class="rwBody"><div class="rwSteps">
 ${steps.map(([title,text],i)=>`<div class="rwStep"><button type="button" data-step="${i}" aria-pressed="${!i}"><span>${i+1}</span>${title}</button><p>${text}</p></div>`).join('')}
 <a class="rwGo" href="${href}">${cta} ${walkIcon('arrow')}</a></div>
 <div class="rwArt"><svg aria-hidden="true" class="rwView" viewBox="-40 -45 720 498" fill="#111827">
 <rect class="rwWindow" width="640" height="414" rx="18" fill="#e5eefb" stroke="white" stroke-width="3"/>
 <path d="M0 60V18Q0 0 18 0H622Q640 0 640 18V60Z" fill="white"/>
 ${steps.map(slide).join('')}</svg>
 <button type="button" class="rwAuto" hidden aria-label="Pause animation">${walkIcon('pause')}${walkIcon('play')}</button></div>
 </div></div>`
}

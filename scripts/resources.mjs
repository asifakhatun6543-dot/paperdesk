import {resourceWalk,walkIcon} from './resource-walk.mjs'
import {comparisons} from '../dist/resources.js'
import {categories,categoryPath} from '../dist/categories.js'
import {chapters} from './guides.mjs'

const matrix=[
 ['Organize','merge','Combine PDFs','Arrange separate PDFs and save one file.','Your team needs to collect files in a shared folder first.'],
 ['Organize','split','Split a document','Save selected sections as separate files.','Several reviewers need access to different sections.'],
 ['Organize','compress','Meet a file size limit','Choose a target and check the output size and fine print.','Your phone runs out of memory and an approved service accepts the file.'],
 ['Edit','pdfedit','Correct a PDF','Edit a line or add a visible signature on your own copy.','You need a signing request, reminders or a record of approvals.'],
 ['Edit','docedit','Revise a Word file','Update text in paragraphs and table cells.','Two writers need to edit one document at the same time.'],
 ['Scan','scanpdf','Scan paper pages','Use the camera or gallery, then rotate and order up to 30 photos.','A team needs a shared inbox for incoming scans.'],
 ['Scan','ocr','Copy printed text','Read printed English from an image or up to 15 PDF pages.','You need another language or a managed batch OCR queue.'],
 ['Scan','searchpdf','Search a scan','Add a searchable English text layer to your PDF.','You need to search across an entire shared archive.'],
 ['Convert','pdfdoc','Convert PDF to Word','Choose editable paragraphs or preserve page appearance as pictures.','Your team needs to review the converted document together.'],
 ['Convert','imgpdf','Bundle photos','Arrange images and export pages as one PDF.','Contributors need to add more photos remotely.'],
 ['Convert','xlsx2pdf','Publish a spreadsheet','Check the page breaks in a PDF copy of your workbook.','A report must update whenever shared data changes.'],
 ['Convert','pptx2pdf','Share presentation slides','Make a PDF handout and check the slide layout.','People need the latest version behind a single link.']
]
const articles={
 'ilovepdf-alternative':{
  title:'iLovePDF alternative for local PDF editing',
  desc:'Compare PDFWITHLOVE with iLovePDF for merging PDFs, signing documents and working with files on your device.',
  lead:'If you want to combine a résumé and certificates without uploading them, open Merge PDF. For a signature request that someone else needs to complete, compare the signing options first.',
  cards:[
   ['Combine local files','Open Merge PDF, choose the files in reading order and use the arrows to move a certificate or cover letter. Create the PDF, then check where each document begins.','merge'],
   ['Start from cloud storage','The iLovePDF online merger offers Google Drive and Dropbox imports. With PDFWITHLOVE, save a local copy first and choose it from your device.','order'],
   ['Sign your own copy','Use PDF Editor to place a visible signature on a form. If someone else must sign, iLovePDF Sign also offers a request workflow. A signature image alone does not record who approved a document.','pdfedit'],
   ['Work on a computer','PDFWITHLOVE runs in a browser. If you prefer installed software, iLovePDF Desktop also offers local processing on Windows and Mac.','compress']
  ],
  sources:[['Online merger','https://www.ilovepdf.com/merge_pdf'],['Sign PDF','https://www.ilovepdf.com/sign-pdf'],['Desktop app','https://www.ilovepdf.com/desktop']],brand:'iLovePDF'
 },
 'smallpdf-alternative':{
  title:'Smallpdf alternative for everyday PDF tasks',
  desc:'Compare PDFWITHLOVE and Smallpdf for combining photos, converting a PDF to Word and sharing the finished document.',
  lead:'Start with what the recipient needs. PDFWITHLOVE makes a file you can keep on your device. Smallpdf also offers an online sharing tool when a link is more convenient.',
  cards:[
   ['Combine a PDF and photos','Smallpdf’s online merger accepts PDFs and JPGs together. In PDFWITHLOVE, use Images to PDF for the photos, then merge that result with the original PDF.','imgpdf'],
   ['Turn a PDF into a draft','Smallpdf offers online PDF to Word conversion. In PDFWITHLOVE, choose editable paragraphs for rewriting or page pictures to keep the visual layout. Check columns and tables after conversion.','pdfdoc'],
   ['Fit an upload limit','Set a target size in Compress PDF, then compare the result with the original. Image-only compression may remove selectable text, links and form fields.','compress'],
   ['Share the finished copy','PDFWITHLOVE saves the file to your device. Attach that copy to your message, or use a sharing service if you need a hosted link. Smallpdf Share creates a link after upload.','pdfview']
  ],
  sources:[['Online merger','https://smallpdf.com/merge-pdf'],['PDF to Word','https://smallpdf.com/pdf-to-word'],['Share PDF','https://smallpdf.com/share-document']],brand:'Smallpdf'
 },
 'local-vs-cloud-tool-matrix':{
  title:'Local vs cloud tool matrix',
  desc:'Compare 12 document tasks side by side. Find a local tool or see when a cloud service with sharing, collaboration or batch features may help.',
  lead:'Pick a task to see what you can do on this device and when a cloud feature could help. Each tool name opens its own page.',
 },
 'pdfwithlove-vs-cloud-tools':{
  title:'PDFWITHLOVE vs cloud tools',
  desc:'Choose where to work on a document. Compare file transfers, device limits, saving, sharing and collaboration with practical examples.',
  lead:'For a one-time edit, you may just need a downloaded copy. For an ongoing team project, decide who needs access and how they will track changes.',
  cards:[
   ['Where the work happens','PDFWITHLOVE processes your selected documents in the browser. The site still loads software and fonts over the network. An upload-based service transfers a copy for processing. Some products offer both modes.','/privacy-policy/','Read the privacy policy'],
   ['What happens after you close the tab','Save your result before leaving. PDFWITHLOVE history records activity without keeping a copy of your document. For a shared workspace, check the provider’s retention and deletion settings.','/storage-policy/','Check storage details'],
   ['When device limits matter','A long, high-resolution scan can use substantial memory. Split it into smaller parts, or consider an approved server-based tool if the job exceeds your device’s capacity.','split'],
   ['When a team gets involved','For a one-off review, annotate a copy and send it through your usual channel. For concurrent editing, access controls or a shared revision history, look for a service that explicitly offers those features.','/office-teams/','Explore team workflows']
  ]
 }
}

export function writeResources({base,tools,groups,shell,output,trail,esc,searchMeta}){
 const lookup=new Map(tools.map(t=>[t.id,t]))
 function target(key,label){
  const tool=lookup.get(key)
  if(!tool&&!/^[#/]/.test(key))throw Error('No resource tool '+key)
  const path=tool?'/tools/'+key+'/':key
  return '<a href="'+path+'">'+esc(label||tool.title)+' <span aria-hidden="true">→</span></a>'
 }
 const tables=()=>`<section id="tasks" class="taskMatrix"><h2>Choose a task</h2>
  <div class="topicFilters" hidden>${['All',...new Set(matrix.map(r=>r[0]))].map((g,i)=>`<button data-choice="${g}" aria-pressed="${i===0}">${g}</button>`).join('')}</div>
  <table><caption>Cloud features vary by provider. Check what your plan includes.</caption>
  <thead><tr><th scope="col">Task</th><th scope="col">On your device with PDFWITHLOVE</th><th scope="col">When a cloud tool may help</th></tr></thead>
  <tbody>${matrix.map(([group,id,name,here,there])=>`<tr data-kind="${group}"><th scope="row">${esc(name)}${target(id)}</th><td data-label="On your device">${esc(here)}</td><td data-label="When cloud tools may help">${esc(there)}</td></tr>`).join('')}</tbody></table></section>`
 const css='<link rel="stylesheet" href="/dist/guides.css">'
 for(const [slug,label] of comparisons){
  const {title,desc,lead,cards,sources,brand}=articles[slug]
  const body=`<main class="howHub compareHub">
  <nav class="crumbtrail" aria-label="Breadcrumb"><a href="/">PDFWITHLOVE</a> / <a href="/guides/">How-to guides</a></nav>
  ${resourceWalk(slug)}
  <div class="rwIntro"><h2>${esc(title)}</h2><p>${esc(lead)}</p></div>
  ${cards?`<div class="guideGrid">${cards.map(([head,copy,id,text],i)=>`<section class="guideCard"><span class="topicIcon tone${i}">${walkIcon(({merge:'files',order:'cloud',pdfedit:'pen',compress:'download',imgpdf:'camera',pdfdoc:'word',pdfview:'share',split:'files'})[id]||['cloud','download','files','share'][i])}</span><h2>${esc(head)}</h2><p>${esc(copy)}</p>${target(id,text)}</section>`).join('')}</div>`:tables()}
${sources?`<section class="comparisonNotes"><h2>Sources and scope</h2><p>PDFWITHLOVE is independent of ${brand}. This comparison covers the tasks above. Check ${brand}’s own pages for current features and limits.</p>${sources.map(([name,href])=>`<a href="${href}">${name} ↗</a>`).join(' ')}</section>`:''}
  <nav class="exploreGuides" aria-label="More comparisons"><h2>Explore more</h2>${comparisons.filter(([key])=>key!==slug).map(([key,name])=>target('/'+key+'/',name)).join('')}${target('/guides/','How-to guides')}</nav></main>`
  const path='/'+slug+'/'
  output(slug+'/index.html',shell(title+' | PDFWITHLOVE',desc,base+path,body,trail(['How-to guides','/guides/'],[label,path])+css+'<script type="module" src="/dist/guides.js"></script>'))
 }
 const md=(name,path)=>'['+name+']('+base+path+')'
 const toolLine=t=>'- '+md(t.title,'/tools/'+t.id+'/')+': '+searchMeta(t).summary
 const directory=groups.map(g=>'- '+md(categories[g][1],categoryPath(g))+': '+categories[g][2])
 const overview=`# PDFWITHLOVE

> Free browser tools for PDF, Office, images, media, data and other tasks. The catalog has ${tools.length} tools in ${groups.length} categories. No account is required to use the tools.

Open the linked page, then select Open to use the tool. Files are processed on the user's device. Web assets and OCR models may require network access. Ratings and support messages are separate online actions. Save the result before closing the tab. Check converted files and recognized text against the original.

## Start here

- ${md('PDFWITHLOVE','/')}
- ${md('All tools','/tools/')}
- ${md('How-to guides','/guides/')}
- ${md('Blog','/blog/')}
- ${md('Press','/press/')}
- ${md('Frequently asked questions','/faq/')}
- ${md('Privacy policy','/privacy-policy/')}
- ${md('Storage policy','/storage-policy/')}
- ${md('Contact','/contact-us/')}

## Comparisons

${comparisons.map(([slug,label])=>'- '+md(label,'/'+slug+'/')).join('\n')}`
 output('llms.txt',overview+'\n\n## Popular tools\n\n'+['pdfedit','docedit','compress','pdfdoc','scanpdf','merge','split','ocr'].map(id=>toolLine(lookup.get(id))).join('\n')+'\n\n## Categories\n\n'+directory.join('\n')+'\n\n## Optional\n\n- '+md('Full tool reference','/llms-full.txt')+'\n')
 const full=groups.map(g=>'## '+md(categories[g][1],categoryPath(g))+'\n\n'+tools.filter(t=>t.group===g).map(t=>{
  const input=t.folder?'Folder':t.accept.includes('*')?'Any file':t.accept.join(', ').toUpperCase()
  return toolLine(t)+(input?' Input: '+input+'.':'')+(t.details!==searchMeta(t).summary?' '+t.details:'')
 }).join('\n')).join('\n\n')
 output('llms-full.txt',overview+'\n\n## Guide topics\n\n'+chapters.map(([slug,title])=>'- '+md(title,'/guides/#'+slug)).join('\n')+'\n\n'+full+'\n')
}

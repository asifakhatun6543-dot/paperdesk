// Render only on Home. Buttons use the same workspace routing as popular cards.
export function overview(total,icon){
 const choices=[
  ['shield','0 KB Uploaded','Keep files on this device','Edit, compress, or convert directly in browser memory. Your documents never touch an external server.','Use a cloud workspace if you need shared team folders or real-time multi-user editing.'],
  ['edit','0s Sign-up','Start without an account','Launch any of the '+total+' free tools instantly — no login wall, no email verification, and no watermarks.','A subscription suite may suit organizations that require managed SSO accounts and approval chains.'],
  ['pages','All-in-One Tab','Finish a document in one place','Convert Word, Excel, or PowerPoint to PDF, edit text, sign, and save the finished copy in one tab.','A desktop suite can help for massive print-press layouts that exceed browser tab memory.'],
  ['optimize','Offline Ready','Works fast, even offline','Powered by local WebAssembly engines — zero upload queues, zero server wait times, works even without internet.','Server-side OCR or batch APIs can help when automating thousands of files from a backend pipeline.']
 ]
 const rows=[
  ['File Privacy','100% On-Device (Never leaves browser)','Uploaded to external servers'],
  ['Account & Limits','Free · No Login · Unlimited','Sign-up / Daily file caps'],
  ['Speed & Offline','Instant local processing · Works offline','Upload & queue wait times'],
  ['Office & OCR','PDF, Word, PPT, Excel + Scan OCR','Separate apps or paid tiers']
 ]
 return `<section class="aboutTools" aria-labelledby="aboutHeading">
 <div class="aboutLead"><div><span class="aboutBadge">100% ON-DEVICE · ZERO UPLOADS</span><h2 id="aboutHeading">What is PDFWITHLOVE?</h2><p>PDFWITHLOVE is a private, local-first toolkit of ${total} browser tools for PDFs, Office documents, images, media, and developer workflows — no installation or account needed.</p></div>
 <div class="examplePath"><b>Try a document workflow</b><div><button data-open="docx2pdf">Word to PDF</button><span class="flowArrow" aria-hidden="true">→</span><button data-open="pdfedit">Edit &amp; sign</button></div></div></div>
 <div class="aboutHead"><h2>Why choose PDFWITHLOVE?</h2><p class="aboutSub">Built for speed, total privacy, and zero sign-ups — right in your browser.</p></div>
 <div class="choiceGrid">${choices.map(([mark,badge,title,ours,other],i)=>`<article style="--card-i:${i}"><div class="cardTop"><span class="cardIcon">${icon(mark,24)}</span><em class="cardMetric">${badge}</em></div><h3>${title}</h3><p>${ours}</p><div class="altZone"><b>When to choose an alternative</b><p>${other}</p></div></article>`).join('')}</div>
 <div class="compareBox" role="region" aria-label="PDFWITHLOVE vs Cloud PDF Tools">
  <div class="compareRow compareHead"><span>Feature</span><span class="oursCol">PDFWITHLOVE</span><span>Cloud PDF Tools</span></div>
  ${rows.map(([feat,ours,theirs])=>`<div class="compareRow"><b>${feat}</b><span class="oursCol"><i aria-hidden="true">✓</i> ${ours}</span><span class="theirsCol">${theirs}</span></div>`).join('')}
 </div>
 </section>`
}

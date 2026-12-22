// Render only on Home. Buttons use the same workspace routing as popular cards.
export function overview(total,icon){
 const choices=[
  ['shield','Keep files on this device','Edit your PDF in this browser. You choose where to save the finished copy.','A cloud workspace can be useful if you need shared storage or live collaboration.'],
  ['edit','Start without an account','Open any of the '+total+' free tools without signing up. Try a sample before choosing your own file.','A subscription suite may suit teams that need managed accounts and approval workflows.'],
  ['pages','Finish a document in one place','Convert a Word document, open the PDF in the editor and save a signed copy in the same tab.','A desktop editor may work better for complex layouts or files that exceed browser memory.']
 ]
 return `<section class="aboutTools" aria-labelledby="aboutHeading">
 <div class="aboutLead"><div><h2 id="aboutHeading">What is PDFWITHLOVE?</h2><p>PDFWITHLOVE is a free collection of browser tools for documents, images, media and data. Edit a PDF, prepare an assignment or resize a photo without installing an app.</p></div>
 <div class="examplePath"><b>Try a document workflow</b><div><button data-open="docx2pdf">Word to PDF</button><span aria-hidden="true">→</span><button data-open="pdfedit">Edit &amp; sign</button></div></div></div>
 <h2>Why choose PDFWITHLOVE?</h2>
 <div class="choiceGrid">${choices.map(([mark,title,ours,other])=>`<article><span>${icon(mark,24)}</span><h3>${title}</h3><p>${ours}</p><div><b>When to choose an alternative</b><p>${other}</p></div></article>`).join('')}</div>
 </section>`
}

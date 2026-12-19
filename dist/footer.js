const sections = [
 ['Edit & organize','#beaaff','M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',[
 ['pdfedit','PDF editor'],['merge','Merge PDF'],['split','Split PDF'],['rotate','Rotate pages'],['compress','Compress PDF']]],
 ['Convert to PDF','#72e0ca','M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',[
 ['docx2pdf','Word to PDF'],['pptx2pdf','PowerPoint to PDF'],['xlsx2pdf','Excel to PDF'],['imgpdf','Images to PDF'],['txtpdf','Text to PDF']]],
 ['Convert from PDF','#ffb68b','M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',[
 ['pdfdoc','PDF to Word'],['pdfppt','PDF to PowerPoint'],['pdfpics','PDF to JPG or PNG'],['pdftxt','PDF to text']]],
 ['Office & images','#94bdff','M3 4h18v13H3zM8 21h8m-4-4v4',[
 ['docedit','Word editor'],['pptedit','PowerPoint editor'],['sheetedit','Excel cell editor'],['jpgsmall','Compress image']]]
]
const footer=document.querySelector('.pd-footer')
const assets=new URL('.',import.meta.url)
const local=new URL('app.js',assets).pathname==='/app.js'
const root=local?assets:new URL('../',assets)
const workspace=document.querySelector('#main')
const all=local?'?all=1':new URL('tools/',root).href
footer.innerHTML=`<div class="pd-wrap">
<div class="pd-head"><a href="${root}" class="pd-name"><img width="34" height="34" src="${new URL('mark.svg',assets)}" alt="">Paperdesk</a>
<a class="pd-all" href="${all}">All tools <span aria-hidden="true">↗</span></a></div>
<div class="pd-links">${sections.map(([name,color,path,links])=>`<section><h2><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${name}</h2>
${links.map(([id,label])=>`<a href="${root}?tool=${id}">${label}</a>`).join('')}</section>`).join('')}</div>
<div class="pd-base"><span>© ${new Date().getFullYear()} PDF With Love</span><span>Files are processed in your browser</span><a href="#top">Back to top ↑</a></div></div>`
footer.querySelector('.pd-base a').onclick=e=>{
 e.preventDefault()
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 document.querySelector('header a, #brand, main a')?.focus({preventScroll:true})
}
if(workspace)footer.querySelector('.pd-all').onclick=e=>{
 const b=document.querySelector('#nav [data-nav="All tools"]')
 if(b&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();b.click()}
}

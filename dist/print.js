import {browserJob,printSheets,workbookPDF,readPDF,render} from './engine.js?v=7f90cd3e3611'

// Build a separate, local document. Editor controls, selection handles and
// the website's UI never enter the print context.
export async function preparePrint(state,tool,edits,tools,status){
 const {kind,file,ocr:{signal}}=state
 const frame=document.createElement('iframe')
 frame.title='Document print preview'
 frame.setAttribute('aria-hidden','true')
 frame.tabIndex=-1
 frame.style.cssText='position:fixed;left:-12000px;top:0;width:900px;height:1200px;border:none;pointer-events:none'
 document.body.append(frame)
 const doc=frame.contentDocument
 const urls=[]
 function release(){
  frame.remove()
  for(const url of urls.splice(0))URL.revokeObjectURL(url)
 }
 function add(tag,parent=doc.body){
  const element=doc.createElement(tag)
  parent.append(element)
  return element
 }
 async function image(blob,container){
  const img=add('img',container)
  img.src=URL.createObjectURL(blob)
  urls.push(img.src)
  await img.decode()
  signal.throwIfAborted()
 }
 try{
  signal.throwIfAborted()
  doc.title=file.name
  const css=add('style',doc.head)
  css.textContent=`
   *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
   html,body{margin:0;padding:0;background:white;color:#111}
   section{position:relative;break-after:page}
   section:last-child{break-after:auto}
   img{display:block;width:100%;height:100%;object-fit:contain}
   .sheet{page:worksheet}
   .sheet img{position:absolute;inset:0;object-position:top left}
   @page worksheet{size:A4 landscape;margin:12mm}
   table{width:100%;border-collapse:collapse;table-layout:fixed;font:10pt/1.3 Arial,sans-serif}
   tr{break-inside:avoid}
   td{padding:4pt;white-space:pre-wrap;overflow-wrap:anywhere;border:.6pt solid #adb7c5}
  `
  // Serialize the same edit snapshot as Download, without marking it saved.
  let source=Object.keys(edits).length?await browserJob(tool,[file],{edits}):file
  signal.throwIfAborted()
  const sheets=kind==='xlsx'?await printSheets(source):null
  if(sheets&&!sheets.some(s=>s.pictures.length||s.overlays.length)){
   for(const {rows,columns} of sheets){
    signal.throwIfAborted()
    // Split wide sheets into readable bands rather than clipping columns.
    for(let i=0;i<Math.max(1,columns.length);i+=10){
     const section=add('section')
     section.className='sheet'
     const table=add('table',section)
     const band=columns.slice(i,i+10)
     for(const cells of rows){
      const row=table.insertRow()
      for(const col of band)row.insertCell().textContent=cells[col]??''
     }
    }
   }
  }else{
   if(sheets)source=new Blob([await workbookPDF(sheets)],{type:'application/pdf'})
   else if(kind!=='pdf')source=await browserJob(tools[kind+'2pdf'],[source])
   signal.throwIfAborted()
   await readPDF(source,async pdf=>{
    for(let n=1;n<=pdf.numPages;n++){
     signal.throwIfAborted()
     status('Preparing page '+n+' of '+pdf.numPages+'…')
     const page=await pdf.getPage(n)
     const {width,height}=page.getViewport({scale:1})
     const section=add('section')
     section.style.page='paper'+n
     css.sheet.insertRule('@page paper'+n+'{size:'+width+'pt '+height+'pt;margin:0}',css.sheet.cssRules.length)
     section.style.height=Math.max(1,height-1)+'pt'
     // Bound the raster per page and release its canvas before the next one.
     const dpi=Math.min(150,72*Math.sqrt(3200000/(width*height)))
     const canvas=await render(pdf,n,dpi)
     try{
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97))
      if(!blob)throw Error('Unable to render page '+n+'.')
      await image(blob,section)
     }finally{canvas.width=canvas.height=0}
    }
   })
  }
  if(!doc.body.childElementCount)throw Error('There are no printable pages in this file.')
  signal.throwIfAborted()
  return {release,print(){
   const win=frame.contentWindow
   win.addEventListener('afterprint',()=>setTimeout(release,0),{once:true})
   try{win.focus();win.print()}catch(e){release();throw e}
  }}
 }catch(e){release();throw e}
}

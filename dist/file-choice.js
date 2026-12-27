// Use the same accepted extensions as the processing code. The four editors
// still open immediately. Other formats can go to several different tools.
export function choicesFor(file,catalog){
 const ext=file.name.split('.').pop().toLowerCase()
 const direct=catalog.filter(t=>!t.folder&&t.accept.includes(ext)&&
  !['docletter','stamp','verify','imgdiff','file-compare','compare'].includes(t.id))
 const preferred=['photo-watermark-remover','video-watermark-remover','imgpdf','scanpdf','csvxls','jsonxls','txtpdf','zip-browser','htmlpdf','epub-to-pdf','imgformat','ocr']
 const rank=t=>preferred.includes(t.id)?preferred.indexOf(t.id):preferred.length
 const general=catalog.filter(t=>['file-inspector','file-type-detector','zip-create'].includes(t.id))
 return {specific:direct.sort((a,b)=>rank(a)-rank(b)),general}
}
export function chooseAction(file,catalog,select){
 const {specific,general}=choicesFor(file,catalog)
 const dialog=document.createElement('dialog')
 dialog.className='fileChoice'
 dialog.setAttribute('aria-labelledby','choiceTitle')
 dialog.innerHTML=`<div class="row"><h2 id="choiceTitle">Open with</h2><button type="button" aria-label="Close" class="iconbtn">×</button></div>
 <strong></strong><p></p><input type="search" aria-label="Filter compatible tools" placeholder="Find a tool"><div class="choiceList"></div><small role="status" hidden>No matching tools.</small>`
 dialog.querySelector('strong').textContent=file.name
 const legacy={doc:'DOCX',ppt:'PPTX',xls:'XLSX'}[file.name.split('.').pop().toLowerCase()]
 dialog.querySelector('p').textContent=specific.length?'Choose a tool. Your file will be ready to use.':legacy?'To edit this older Office file, save it as '+legacy+' in your office app. You can still inspect or archive the original here.':'No editor for this format yet. Inspect the file or save a ZIP copy.'
 const list=dialog.querySelector('.choiceList'),search=dialog.querySelector('input')
 const options=[...specific,...general]
 for(const t of options){
  const option=document.createElement('button')
  option.type='button'
  option.textContent=t.title
  option.setAttribute("aria-label",t.title)
  option.onclick=()=>{dialog.close();select(t.id)}
  list.append(option)
 }
 search.hidden=options.length<8
 search.oninput=()=>{
  const query=search.value.toLowerCase().trim()
  for(const button of list.children)button.hidden=!button.textContent.toLowerCase().includes(query)
  dialog.querySelector('small').hidden=!!list.querySelector('button:not([hidden])')
 }
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 dialog.showModal()
}

// Read inert markup only. Never attach user HTML to the live document.
export function htmlBlocks(source,images=false){
 const template=document.createElement('template')
 template.innerHTML=source
 const out=[]
 let buffer='',heading=0,visits=0,chars=0
 function flush(){
  const text=buffer.replace(/\s+/g,' ').trim()
  buffer=''
  if(text)out.push({text,heading:!!heading,size:heading?Math.max(13,24-heading*2):undefined})
 }
 function visit(node,depth){
  if(++visits>50000||depth>100||out.length>5000||chars>250000)throw Error('HTML is too large or deeply nested.')
  if(node.nodeType===3){buffer+=node.data;chars+=node.length;return}
  if(node.nodeType!==1||node.matches('script,style,template,iframe,object,embed,link,meta,title,noscript,svg,canvas,[hidden],audio,video'))return
  const name=node.localName
  if(name==='img'){
   const src=node.getAttribute('src')||''
   if(images&&/^data:image\/(png|jpeg);base64,/i.test(src)){
    flush()
    const binary=atob(src.slice(src.indexOf(',')+1))
    out.push({image:new Blob([Uint8Array.from(binary,ch=>ch.charCodeAt(0))],{type:src.slice(5,src.indexOf(';'))})})
   }else if(node.getAttribute('alt'))buffer+=' '+node.getAttribute('alt')+' '
   return
  }
  if(name==='tr'){
   flush()
   const cells=Array.from(node.cells,cell=>{
    const copy=cell.cloneNode(true)
    copy.querySelectorAll('script,style,template,iframe,[hidden]').forEach(e=>e.remove())
    return copy.textContent.replace(/\s+/g,' ').trim()
   })
   chars+=cells.join('').length
   if(cells.length)out.push({cells,heading:!!node.querySelector('th')})
   return
  }
  const block=/^(h[1-6]|p|li|section|div|article|aside|br|hr|main|header|footer|blockquote|table|pre|address|figure|figcaption|ul|ol)$/.test(name)
  if(block)flush()
  const previous=heading
  if(/^h[1-6]$/.test(name))heading=Number(name[1])
  if(name==='li')buffer='• '
  for(const child of node.childNodes)visit(child,depth+1)
  if(block)flush()
  heading=previous
 }
 for(const child of template.content.childNodes)visit(child,0)
 flush()
 if(chars>250000||out.length>5000)throw Error('Use a shorter document.')
 if(!out.length)throw Error('No supported content found. Choose HTML with text or a table.')
 return out
}
export function htmlDocument(body){
 return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>PDFWITHLOVE document</title><style>body{margin:0;background:#ececf4;font:17px/1.55 system-ui;color:#202034}main{max-width:960px;margin:auto}section{margin:16px;background:white;break-after:page}section:last-child{break-after:auto}img{width:100%;display:block}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:5%;font:inherit}@media print{body{background:white}section{margin:0}}</style></head><body><main>${body}</main></body></html>`
}

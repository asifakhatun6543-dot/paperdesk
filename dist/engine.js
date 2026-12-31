import {pdfPictures} from './object-select.js?v=881c012da7b1'
import {safeURL} from './format-bar.js?v=dea035a0d41a'
import {wordLines,wordChanges,wordText,repairWordDrawings,orderRunProperties} from './word-runs.js?v=c822cef31817'
import {wordScan} from './word-scan.js?v=6fd44b9eb88d'
import {compressors,fitTarget,lengthOf} from './targets.js?v=4699859b41ef'
import {cleanBox,renderPicture,scanLines,prepareScan,drawFitted} from './scan.js?v=37be4260c569'
import {bounds,noteInk,linkTextOps,renderedInk} from './markup.js?v=4e7bdc946e3b'
// All processing is local to the browser.
const {PDFDocument:PDF,PDFName,PDFDict,PDFHexString,StandardFonts,rgb,degrees}=window.PDFLib
const key=s=>PDFName.of(s),ext=f=>f.name.split('.').pop().toLowerCase(),bytes=async f=>new Uint8Array(await f.arrayBuffer())
const check=(x,msg='Check your input and try again.')=>{if(!x)throw Error(msg);return x}
const pack=z=>z.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:8}})
const json=x=>JSON.stringify(x,null,2)
const lines=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
import {htmlDocument,htmlBlocks} from './webfiles.js?v=51b6beab7362'
const types={odt:'application/vnd.oasis.opendocument.text',odp:'application/vnd.oasis.opendocument.presentation',html:'text/html',txt:'text/plain',md:'text/markdown',json:'application/json',csv:'text/csv',pdf:'application/pdf',png:'image/png',webp:'image/webp',jpg:'image/jpeg',zip:'application/zip',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
const script=path=>new Promise((done,fail)=>{let s=document.createElement('script');s.src=path;s.onload=done;s.onerror=()=>fail(Error('Check your connection and try again.'));document.head.append(s)})
export async function browserJob(t,files,opts={},action='run'){
 const k=t.id,f=files[0],o={...opts},g=t.group
 if(action==='page')return readPDF(f,async d=>{
  const c=await render(d,o.page+1,96)
  try{return {count:d.numPages,image:c.toDataURL().split(',')[1],model:o.selectable?await pageModel(d,o.page):null}}
  finally{c.width=0}
 })
 if(t.toolbox)return (await import('./toolbox.js?v=9876714eec94')).runTool(t,files,o,{readPDF,render,canvas,picture,encode,pack,print,readCSV,pageModel,detectWords,fontCSS})
 if(t.action)return (await import('./utilities.js?v=538bba7f617e')).utility(t,f,o)
 for(const field of t.fields){
  let x=field.name,v=o[x]??field.value
  if(field.kind==='number'){v=Number(v);check(Number.isInteger(v)&&v>=field.low&&v<=field.high,'Check '+field.label+'.')}
  else if(x!=='replace')check(String(v).trim().length,'Enter '+field.label+'.')
  o[x]=v
 }
 if(['alternate','compare','verify','imgdiff','stamp','docletter'].includes(k))check(files.length===2,'Please choose exactly two files.')
 if(t.pdfKit)return (await import('./pdf-kit.js?v=75f7f94cbae9')).runPDF(t,f,o,action,{readPDF,render,pageList,insertPage})
 if(['joinrows','merge'].includes(k))check(files.length>1,'Please choose at least two files.')
 if(k==='stamp')check(ext(f)==='pdf'&&['jpg','png','jpeg'].includes(ext(files[1])),'Place a PDF first and an image second.')
 if(k==='docletter')check(ext(f)==='docx'&&ext(files[1])==='csv','Place a Word file first and a CSV second.')
 let d
 if(o.targetBytes&&compressors[k])d=await sizeJob(k,o,f)
 else if(k==='scanpdf')d=await (await import('./scanner.js?v=0e585188dcb8')).createScanPDF(files,o,await PDF.create(),insertPage)
 else if(k==='pdfhtml')d=await readPDF(f,async doc=>{
  const sections=[]
  for(const n of pageList(o.pages,doc.numPages)){
   let content
   if(o.mode==='Readable text'){
    const page=await doc.getPage(n+1)
    const text=await readText(page)
    page.cleanup()
    check(text,'No selectable text on page '+(n+1)+'. Choose Page images or use Scan to text.')
    content='<pre>'+escape(text)+'</pre>'
   }else{
    const c=await render(doc,n+1,120)
    content='<img alt="Page '+(n+1)+'" src="'+c.toDataURL('image/jpeg',.92)+'">'
    c.width=0
   }
   sections.push('<section>'+content+'</section>')
  }
  return htmlDocument(sections.join(''))
 })
 else if(k==='texthtml')d=htmlDocument('<section><pre>'+escape(await f.text())+'</pre></section>')
 else if(['htmlpdf','htmlword','htmltext'].includes(k)){
  const blocks=htmlBlocks(await f.text(),k==='htmlpdf')
  const plain=b=>b.cells?b.cells.join('\t'):b.text
  const [w,h]=o.paper==='Letter'?[612,792]:[595,842]
  if(k==='htmlpdf')d=await print(blocks,o.orientation==='Landscape'?{w:h,h:w}:{w,h})
  else if(k==='htmlword')d=await word(blocks.map(b=>b.heading?{title:plain(b)}:plain(b)))
  else d=blocks.map(plain).join('\n')
 }
 else if(["audit", "detach", "dochead", "docx2odt", "docx2rtf", "fonts", "highlight", "imgdpi", "lock", "odp2pdf", "odp2pptx", "ods2pdf", "ods2xlsx", "odt2docx", "odt2pdf", "pdfedit", "pdfimgs", "pdfxls", "pptadd", "pptsplit", "pptx2odp", "redact", "searchpdf", "strike", "tabs", "underline", "unlock", "xlsx2ods"].includes(k))d=await extension(k,f,o,action)
 else if(['txtdoc','newdoc','checklist'].includes(k))d=await word(k==='newdoc'?[{title:o.title},...o.body.split('\n')]:k==='checklist'?lines(o.lines).map(l=>'☐  '+l):(await f.text()).split(/\r?\n/))
 else if(['hash','verify'].includes(k)||g==='Study & office')d=await study(k,o,files)
 else if(g==='Images'||['imgpdf','pptphoto','docpic','jpgsmall','strip'].includes(k))d=await pictures(k,o,files)
 else if(k==='ocr')d=await recognize(f,o)
 else if(k==='txtpdf')d=await print((await f.text()).split(/\r?\n/).map(text=>({text})))
 else if(['txtppt','newppt'].includes(k))d=await slides(o.ratio,(o.body||await f.text()).trim().split(/\r?\n\s*\r?\n/))
 else if(g==='Spreadsheets'||k==='xlsx2pdf')d=await sheets(k,o,files,action)
 else if(['docx','pptx','xlsx'].includes(ext(f)))d=await office(k,o,files,action)
 else d=await pdfJob(k,o,files)
 if(action==='inspect')return d
 const suffix=t.out==='format'?o.format:t.out||ext(f)
 check(d!=null&&d!=='','No matching content was found.')
 const out=new File([d],'pdfwithlove-'+k+'.'+suffix,{type:types[suffix]})
 check(out.size>0,'The result was empty.')
 return out
}
const escape=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
async function archive(f){
 const z=await JSZip.loadAsync(await bytes(f)),list=Object.values(z.files)
 check(list.length<4000&&list.reduce((n,x)=>n+(x._data?.uncompressedSize||0),0)<Math.max(90*1024**2,100*f.size),'This Office file expands beyond the browser limit.')
 return z
}
function parse(s){
 check(s.length<12582912&&!/<!DOCTYPE|<!ENTITY/i.test(s),'Unsupported XML content.')
 return OXML.xml2js(s,{alwaysChildren:true,captureSpacesBetweenElements:true,ignoreComment:true,ignoreInstruction:true})
}
const read=async(z,path)=>parse(await check(z.file(path),'Missing document part. Choose a standard unencrypted copy.').async('string'))
const child=(x,name)=>x?.elements?.find(e=>e.name===name)
const all=(x,name)=>{let a=[];function visit(e,level){check(level<120,'Document structure too complex.');if(e.name===name)a.push(e);e.elements?.forEach(k=>visit(k,level+1))}if(x)visit(x,0);return a}
const first=(x,name)=>all(x,name)[0],at=(x,name)=>x?.attributes?.[name]
const val=x=>x?.elements?.map(e=>e.text??e.cdata??val(e)).join('')||''
const set=(x,s)=>x.elements=[{type:'text',text:String(s)}]
const el=(name,attributes={},elements=[])=>({type:'element',name,attributes,elements})
function ensure(x,name,attrs={},before=false){
 let n=child(x,name)
 if(!n){n=el(name);(x.elements??=[])[before?'unshift':'push'](n)}
 Object.assign(n.attributes??={},attrs);return n
}
function emit(n){
 if(!n.name)return escape(n.text??n.cdata??'')
 const a=Object.entries(n.attributes||{}).map(([k,v])=>' '+k+'="'+escape(v)+'"').join('')
 return '<'+n.name+a+(n.elements?.length?'>'+n.elements.map(emit).join('')+'</'+n.name+'>':'/>')
}
const save=(z,path,x)=>z.file(path,head+x.elements.map(emit).join(''))
async function rels(z,part){
 const i=part.lastIndexOf('/')+1,dir=part.slice(0,i),filename=dir+'_rels/'+part.slice(i)+'.rels'
 if(!z.file(filename))return {}
 const rel=all(await read(z,filename),'Relationship').filter(n=>at(n,'TargetMode')!=='External')
 return Object.fromEntries(rel.map(n=>[at(n,'Id'),new URL(at(n,'Target'),'https://office.local/'+dir).pathname.slice(1)]))
}
const csv=rows=>'\ufeff'+rows.map(row=>row.map(v=>{
 let s=String(v??'');if(/^\s*[=+\-@\t\r]/.test(s)&&!/^[-+]?\d+(\.\d+)?$/.test(s))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}).join(',')).join('\r\n')
function readCSV(str){
 const rows=[];let row=[],s='',quoted=false,n=0
 str=str.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n')
 for(let i=0;i<=str.length;i++){
  const c=str[i]
  if(c==='"'){if(quoted&&str[i+1]==='"'){s+='"';i++}else quoted=!quoted}
  else if(c===undefined||(!quoted&&(c===','||c==='\n'))){
   row.push(s);s='';check(++n<=200000,'Table exceeds 200,000 cells.')
   if(c!==','){if(row.length>1||row[0]!==''||c!==undefined)rows.push(row);row=[]}
  }else s+=c
 }
 check(!quoted&&rows.length,'Check CSV quotes and rows.');return rows
}
function column(i){return (i>=26?column(Math.floor(i/26)-1):'')+String.fromCharCode(65+i%26)}
function xlsx(rows){
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/',r=ns+'officeDocument/2006/relationships',main=ns+'spreadsheetml/2006/main'
 const rel=(t,p)=>head+`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${r}/${t}" Target="${p}"/></Relationships>`
 z.file('[Content_Types].xml',head+`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`)
 z.file('_rels/.rels',rel('officeDocument','xl/workbook.xml'))
 z.file('xl/_rels/workbook.xml.rels',rel('worksheet','worksheets/sheet1.xml'))
 z.file('xl/workbook.xml',head+`<workbook xmlns="${main}" xmlns:r="${r}"><sheets><sheet name="PDFWITHLOVE" sheetId="1" r:id="rId1"/></sheets></workbook>`)
 const max=rows.reduce((n,row)=>Math.max(n,row.length),0)
 check(max&&max<=16384&&max*rows.length<=250000,'Use a smaller table.')
 let sheet=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((x,j)=>{
  check(String(x??'').length<=32767,'One cell exceeds the Excel text limit.')
  return '<c r="'+column(j)+(i+1)+'" '+(typeof x==='number'?'t="n"><v>'+x+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+escape(x)+'</t></is>')+'</c>'
 }).join('')+'</row>').join('')
 z.file('xl/worksheets/sheet1.xml',head+`<worksheet xmlns="${main}"><cols><col min="1" max="${max}" width="22" customWidth="1"/></cols><sheetData>${sheet}</sheetData><autoFilter ref="A1:${column(max-1)}${rows.length}"/></worksheet>`)
 return pack(z)
}
// Print all visible worksheets in workbook order, with the edited cell
// values and drawing layers from the same local file used for download.
// Keep text links in the document's own relationships, scoped to its part.
const relNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
async function textLinks(z,path,doc,items,edits,page=0){
 const split=path.lastIndexOf('/')+1,file=path.slice(0,split)+'_rels/'+path.slice(split)+'.rels'
 const table=z.file(file)?await read(z,file):parse('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>')
 const links=first(table,'Relationships'),byId=new Map(all(table,'Relationship').filter(n=>at(n,'Type')===relNS+'/hyperlink').map(n=>[at(n,'Id'),safeURL(at(n,'Target')||'')]))
 const byKey=new Map(items.map(it=>[it.key,it]))
 let dirty=false
 const issued=new Map()
 const rid=url=>{
  if(issued.has(url))return issued.get(url)
  const id='link'+crypto.randomUUID().replaceAll('-','')
  links.elements.push(el('Relationship',{Id:id,TargetMode:'External',Type:relNS+'/hyperlink',Target:url}))
  dirty=true
  const attrs={'xmlns:r':relNS,'r:id':id}
  issued.set(url,attrs);return attrs
 }
 function change(key,old,write){
  const item=byKey.get(key),edit=edits?.[key]
  if(item&&old&&byId.get(at(old,'r:id')))item.href=byId.get(at(old,'r:id'))
  if(edit?.href==null)return
  const url=safeURL(edit.href)
  write(url?rid(url):null)
 }
 if(path.startsWith('xl/')){
  const sheet=first(doc,'worksheet'),existing=new Map(all(sheet,'hyperlink').map(n=>[at(n,'ref'),n]))
  for(const item of items){
   const old=existing.get(item.address)
   change(item.key,old,attrs=>{
    let group=child(sheet,'hyperlinks')
    if(!group&&attrs){
     const i=sheet.elements.findIndex(n=>['printOptions','pageMargins','pageSetup','headerFooter','drawing','legacyDrawing','extLst'].includes(n.name))
     group=el('hyperlinks');sheet.elements.splice(i<0?sheet.elements.length:i,0,group)
    }
    if(!group)return
    if(old)group.elements=group.elements.filter(n=>n!==old)
    if(attrs)group.elements.push(el('hyperlink',{ref:item.address,...attrs}))
   })
  }
  sheet.elements=sheet.elements.filter(n=>n.name!=='hyperlinks'||n.elements?.length)
 }else{
  const slide=path.startsWith('ppt/'),prefix=slide?'a:':'w:'
  all(doc,prefix+'p').forEach((p,i)=>{
   let j=0
   const runs=all(p,prefix+'r')
   for(const run of runs){
    const nodes=run.elements.filter(n=>n.name===prefix+'t')
    if(!nodes.length)continue
    const keys=nodes.map(()=>page+'.'+i+'.'+j++)
    if(slide){
     const old=first(run,'a:hlinkClick')
     change(keys[0],old,attrs=>{
      const prop=ensure(run,'a:rPr',{},true)
      prop.elements=prop.elements.filter(n=>n!==old)
      if(attrs)prop.elements.push(el('a:hlinkClick',attrs))
     })
    }else{
     const old=p.elements.find(n=>n.name==='w:hyperlink'&&n.elements.includes(run))
     change(keys[0],old,attrs=>{
      if(!val(run).trim())attrs=null
      if(old)p.elements.splice(p.elements.indexOf(old),1,...old.elements)
      const idx=p.elements.indexOf(run)
      if(attrs&&idx>=0)p.elements.splice(idx,1,el('w:hyperlink',attrs,[run]))
     })
    }
   }
  })
 }
 // Native Office links above attach to runs or cells. For floating text
 // and scanned pictures keep the clickable area inside the edited region.
 for(const m of Object.values(edits||{})){
  if(m.page!==page||m.removed||(!m.added&&!m.scan)||!m.href)continue
  const url=safeURL(m.href)
  if(!url||path.startsWith('xl/'))continue
  const box=m.added?bounds(m):m.linkBox
  if(!box)continue
  const {x,y,w,h}=box,link=rid(url)['r:id']
  if(path.startsWith('ppt/')){
   const tree=first(doc,'p:spTree'),id=Math.max(1,...all(doc,'p:cNvPr').map(n=>+at(n,'id')))+1
   const emu=v=>Math.round(v*12700)
   const shape=parse(`<p:sp xmlns:r="${relNS}"><p:nvSpPr><p:cNvPr id="${id}" name="Text link"><a:hlinkClick r:id="${link}"/></p:cNvPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm rot="${Math.round((m.angle||0)*60000)}"><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="0"/></a:srgbClr></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`)
   tree.elements.push(shape.elements[0])
  }else{
   const p=first(doc,'w:p')
   if(!p)continue
   const rect=el('v:rect',{'xmlns:v':'urn:schemas-microsoft-com:vml',style:'position:absolute;mso-position-horizontal-relative:page;mso-position-vertical-relative:page;margin-left:'+x+'pt;margin-top:'+y+'pt;width:'+w+'pt;height:'+h+'pt;rotation:'+(m.angle||0),stroked:'f'},[el('v:fill',{opacity:'0'})])
   p.elements.push(el('w:hyperlink',{'xmlns:r':relNS,'r:id':link},[el('w:r',{},[el('w:pict',{},[rect])])]))
  }
 }
 if(dirty)save(z,file,table)
}
// Clone a cell's style before editing it. Shared styles can be used by other sheets.
function sheetStyle(styles,c,edit){
 const fonts=first(styles,'fonts'),formats=first(styles,'cellXfs')
 if(!fonts||!formats)return {}
 const xf=(formats.rows??=all(formats,'xf'))[+at(c,'s')||0]
 if(!xf)return {}
 const font=(fonts.rows??=all(fonts,'font'))[+at(xf,'fontId')||0]
 const result={}
 if(font){
  const face=at(child(font,'name'),'val'),size=+at(child(font,'sz'),'val')
  if(face)result.font=face
  if(size)result.size=size
  for(const [prop,tag] of [['bold','b'],['italic','i']])result[prop]=!!child(font,tag)&&at(child(font,tag),'val')!=='0'
  const rgb=at(child(font,'color'),'rgb')
  if(rgb)result.color='#'+rgb.slice(-6)
 }
 const rot=+at(child(xf,'alignment'),'textRotation')
 if(rot>0&&rot<=180)result.angle=rot<=90?-rot:rot-90
 if(!edit||!['font','size','bold','italic','color','angle'].some(n=>edit[n]!=null))return result
 const copy=structuredClone(xf)
 if(font){
  const f=structuredClone(font)
  for(const [k,n] of [['font','name'],['size','sz'],['bold','b'],['italic','i'],['color','color']]){
   if(edit[k]==null||edit[k]==='')continue
   f.elements=f.elements.filter(x=>x.name!==n)
   if(edit[k]!==false)f.elements.push(el(n,k==='color'?{rgb:'FF'+edit[k].slice(1).toUpperCase()}:{val:edit[k]===true?1:edit[k]}))
  }
  copy.attributes.fontId=all(fonts,'font').length;copy.attributes.applyFont=1
  fonts.elements.push(f);fonts.attributes.count=copy.attributes.fontId+1
 }
 if(edit.angle!=null){
  ensure(copy,'alignment',{textRotation:edit.angle>0?90+edit.angle:-edit.angle},true)
  copy.attributes.applyAlignment=1
 }
 c.attributes.s=all(formats,'xf').length
 formats.elements.push(copy);formats.attributes.count=c.attributes.s+1
 return result
}

export function printSheets(file){
 return table(file,'sheetedit',{},'print')
}
async function table(f,k,o,action){
 if(ext(f)==='csv')return readCSV(await f.text())
 const z=await archive(f),w=await read(z,'xl/workbook.xml'),links=await rels(z,'xl/workbook.xml')
 const strings=z.file('xl/sharedStrings.xml')?all(await read(z,'xl/sharedStrings.xml'),'si').map(si=>all(si,'t').map(val).join('')):[]
 const styles=k==='sheetedit'&&z.file('xl/styles.xml')?await read(z,'xl/styles.xml'):null
 const formulas=[],printable=[]
 const sheets=all(w,'sheet'),sheetNames=sheets.map(sheet=>at(sheet,'name'))
 for(const [page,sheet] of sheets.entries()){
  if(action==='print'){
   if(o.firstOnly&&page>0)break
   if(['hidden','veryHidden'].includes(at(sheet,'state')))continue
  }else if(k==='sheetedit'){
   if(action==='inspect'&&page!==(o.page||0))continue
   if(action!=='inspect'&&!Object.keys(o.edits||{}).some(key=>page?key.startsWith(page+'.'):key.startsWith('0.')||/^[A-Z]/.test(key)))continue
  }
  const path=links[at(sheet,'r:id')],xml=await read(z,path),items=[],rows=[],rowNumbers=[],hiddenRows=new Set()
  // Sparse workbooks omit empty cells. Insert only addresses edited by the
  // user, in spreadsheet order. Leave existing styles and formulas alone.
  if(k==='sheetedit'&&action==='run'){
   const sheetData=first(xml,'sheetData')
   const cellIndex=a=>[...a.match(/^[A-Z]+/)[0]].reduce((v,c)=>v*26+c.charCodeAt(0)-64,0)
   const byNumber=new Map(all(xml,'row').map(row=>[+at(row,'r'),row]))
   for(const [key,edit] of Object.entries(o.edits||{})){
    const address=page?key.slice((page+'.').length):key
    if(page&&!key.startsWith(page+'.')||!edit.emptyCell||!edit.text||!sheetData||!/^([A-Z]{1,3})([1-9]\d{0,6})$/.test(address))continue
    const n=+address.match(/\d+$/)[0]
    let row=byNumber.get(n)
    if(!row){
     row=el('row',{r:String(n)})
     const list=sheetData.elements??=[],before=list.findIndex(x=>x.name==='row'&&+at(x,'r')>n)
     list.splice(before<0?list.length:before,0,row);byNumber.set(n,row)
    }
    const cells=row.elements??=[]
    if(cells.some(c=>at(c,'r')===address))continue
    const before=cells.findIndex(c=>c.name==='c'&&cellIndex(at(c,'r'))>cellIndex(address))
    cells.splice(before<0?cells.length:before,0,el('c',{r:address}))
   }
  }
  for(let row of all(xml,'row')){
   if(action==='print'){
    const n=+at(row,'r')-1
    const index=Number.isInteger(n)&&n>=0?n:rowNumbers.length+hiddenRows.size
    if(['1','true'].includes(at(row,'hidden'))){hiddenRows.add(index);continue}
    rowNumbers.push(index)
   }
   let arr=[]
   for(const c of row.elements.filter(x=>x.name==='c')){
    const address=at(c,'r'),type=at(c,'t'),formula=child(c,'f')
    check(/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(address),'Invalid cell address.')
    const idx=[...address.match(/^[A-Z]+/)[0]].reduce((v,l)=>26*v+l.charCodeAt(0)-64,0)-1
    check(idx<1000&&items.length<200000,'Worksheet too large.')
    let v=val(child(c,'v'))
    if(type==='s')v=strings[Number(v)]??''
    if(type==='inlineStr')v=all(c,'t').map(val).join('')
    if((!type||type==='n')&&v!==''&&Number.isFinite(+v))v=+v
    if(formula)formulas.push({sheet:at(sheet,'name'),address,formula:'='+val(formula)})
    const key=page?page+'.'+address:address
    items.push({...sheetStyle(styles,c,formula?null:o.edits?.[key]),key,address,text:formula?'='+val(formula):String(v),numeric:typeof v==='number',readonly:!!formula})
    arr[idx]=action==='print'&&formula&&!v&&v!==0?'='+val(formula):v
    let edit=o.edits?.[key]
    if(k==='sheetedit'&&edit&&!formula){
     const numeric=edit.numeric??typeof v==='number'
     if(numeric)check(edit.text.trim()&&Number.isFinite(+edit.text),'Check numeric value in '+address+'.')
     c.attributes.t=numeric?'n':'inlineStr';c.elements=[]
     set(numeric?ensure(c,'v'):ensure(ensure(c,'is'),'t',{'xml:space':'preserve'}),numeric?Number(edit.text):edit.text)
    }
   }
   rows.push(arr)
  }
  if(k==='sheetedit')await textLinks(z,path,xml,items,o.edits,page)
  if(k==='formulas')continue
  if(action==='inspect'||action==='print'){
   const overlays=[],pictures=[],drawing=first(xml,'drawing')
   if(drawing){
    const part=(await rels(z,path))[at(drawing,'r:id')]
    if(part&&z.file(part)){
     const shapes=await read(z,part),links=await rels(z,part)
     // Both default and prefixed spreadsheetDrawing namespaces are common.
     const local=(n,name)=>n?.elements?.find(e=>e.name?.split(':').pop()===name)
     const root=local(shapes,'wsDr')
     for(const anchor of root?.elements||[]){
      const pic=local(anchor,'pic')
      if(!pic)continue
      const props=local(local(pic,'nvPicPr'),'cNvPr')
      if(['1','true'].includes(at(props,'hidden')))continue
      if(action==='print'&&['0','false'].includes(at(local(anchor,'clientData'),'fPrintsWithSheet')))continue
      const overlay=['Paperdesk overlay','PDFWITHLOVE overlay'].includes(at(props,'name'))
      const img=await officeImage(z,links,pic)
      if(!img)continue
      if(overlay){overlays.push(img);continue}
      const point=node=>({
       col:+val(local(node,'col'))||0,row:+val(local(node,'row'))||0,
       x:(+val(local(node,'colOff'))||0)/9525,y:(+val(local(node,'rowOff'))||0)/9525
      })
      const pos=local(anchor,'pos'),end=local(anchor,'to'),size=local(anchor,'ext')
      const origin=pos?{x:+at(pos,'x')/9525,y:+at(pos,'y')/9525}:point(local(anchor,'from'))
      pictures.push({img,origin,end:end?point(end):null,w:+at(size,'cx')/9525,h:+at(size,'cy')/9525})
     }
    }
   }
   if(action==='print'){
    const hidden=all(xml,'col').filter(c=>['1','true'].includes(at(c,'hidden')))
    const hiddenCol=i=>hidden.some(c=>i+1>=+at(c,'min')&&i+1<=+at(c,'max'))
    let width=rows.reduce((max,r)=>Math.max(max,r.length),0)
    let height=0
    const visible=[]
    for(const pic of pictures){
     const {origin:p,end}=pic
     if(p.row!=null&&(hiddenRows.has(p.row)||hiddenCol(p.col)))continue
     // Absolute anchors have no cell address. Match the canvas grid units.
     const col=p.col??Math.floor(p.x/124),row=p.row??Math.floor(p.y/35)
     const dx=p.col==null?p.x%124:p.x,dy=p.row==null?p.y%35:p.y
     const w=end?(end.col-col)*124+end.x-dx:pic.w,h=end?(end.row-row)*35+end.y-dy:pic.h
     if(![col,row].every(Number.isInteger)||col<0||row<0||!(w>0&&h>0&&w<=16000&&h<=16000))continue
     check(col<1000&&row<50000,'Picture is outside the printable area.')
     visible.push({img:pic.img,col,row,dx,dy,w,h})
     width=Math.max(width,col+Math.ceil((dx+w)/124))
     height=Math.max(height,row+1)
    }
    let output=rows
    if(visible.length){
     // Keep blank rows before an image so a sparse sheet does not shift it up.
     height=rowNumbers.reduce((n,r)=>Math.max(n,r+1),height)
     check(height*width<=200000,'Worksheet too large to print.')
     const byRow=new Map(rowNumbers.map((r,i)=>[r,rows[i]]))
     const anchors=new Set(visible.map(p=>p.row)),positions=new Map()
     output=[]
     for(let r=0;r<height;r++){
      if(hiddenRows.has(r))continue
      if(anchors.has(r))positions.set(r,output.length)
      output.push(byRow.get(r)||[])
     }
     for(const pic of visible)pic.row=positions.get(pic.row)
    }
    check(width*output.length<=200000,'Worksheet too large to print.')
    const columns=Array.from({length:width},(_,i)=>i).filter(i=>!hiddenCol(i))
    if((columns.length&&output.length)||overlays.length)printable.push({page,rows:output,columns,overlays,pictures:visible})
    continue
   }
   return {items,overlays,pictures,count:sheets.length,sheetNames}
  }
  if(k==='sheetedit'){if(styles)save(z,'xl/styles.xml',styles);await officeMarks(z,path,xml,o.edits,page);save(z,path,xml);continue}
  return rows
 }
 if(action==='print')return printable
 if(k==='sheetedit'&&action!=='inspect')return pack(z)
 if(k==='formulas')return json(formulas)
 throw Error('No worksheet found.')
}
// Use the same visible sheets, image placements and page mapping for print,
// Done → PDF and the standalone Excel converter.
export async function workbookPDF(sheets,mapping=[],bandSize=12){
 const pdf=await PDF.create()
 for(const {page,rows,columns,overlays,pictures} of sheets){
  const first=pdf.getPageCount()
  // Match the editor's 124 × 35 pixel grid. Original and duplicated
  // graphics share this scale, including on otherwise empty worksheets.
  const grid=pictures.length||overlays.length
  const scale=grid?Math.min(.75,499/(124*Math.max(1,Math.min(columns.length,bandSize)))):0
  for(let col=0;col<columns.length;col+=bandSize){
   const band=columns.slice(col,col+bandSize)
   const blocks=rows.map((row,i)=>({cells:band.map(c=>row[c]??''),heading:!i,blank:!row.length}))
   for(const pic of pictures){
    const index=band.indexOf(pic.col)
    if(index<0)continue
    const block=blocks[pic.row]
    block.images??=[]
    block.images.push({...pic,index})
   }
   const source=await PDF.load(await print(blocks,{gridScale:scale}))
   for(const p of await pdf.copyPages(source,source.getPageIndices()))pdf.addPage(p)
  }
  if(overlays.length&&first===pdf.getPageCount())pdf.addPage()
  while(mapping.length<pdf.getPageCount())mapping.push(page)
  for(const overlay of overlays){
   const p=pdf.getPage(first),image=await pdf.embedPng(await overlay.arrayBuffer())
   // The overlay bitmap also includes the preview's row/column headers.
   const factor=Math.min(scale,(p.getWidth()-48)/image.width,(p.getHeight()-48)/image.height)
   const {width,height}=image.scale(factor)
   p.drawImage(image,{x:48-46*factor,y:p.getHeight()-48+32*factor-height,width,height})
  }
 }
 check(pdf.getPageCount(),'No visible worksheets to export.')
 return pdf.save()
}
async function sheets(k,o,files,action){
 const f=files[0]
 if(k==='jsonxls'){
  const a=JSON.parse(await f.text())
  check(Array.isArray(a)&&a.length&&a.every(v=>v&&typeof v==='object'&&!Array.isArray(v)),'Use an array of JSON objects.')
  let h=[...new Set(a.flatMap(Object.keys))];check(h.length*a.length<200000,'Table too large.')
  return xlsx([h,...a.map(v=>h.map(k=>!Object.hasOwn(v,k)?'':typeof v[k]==='object'?json(v[k]):v[k]))])
 }
 if(k==='xlsx2pdf'&&ext(f)==='xlsx'){
  // The standalone tool promises the first worksheet only.
  const first=await table(f,'sheetedit',{firstOnly:true},'print')
  check(first.length,'No visible data on the first worksheet.')
  check(first[0].columns.length<=14,'For a readable PDF, use up to 14 columns.')
  return workbookPDF(first,[],14)
 }
 let rows=await table(f,k,o,action)
 if(k==='formulas'||k==='sheetedit')return rows
 const max=rows.reduce((n,x)=>Math.max(n,x.length),0)
 check(max&&max*rows.length<=200000&&rows.length<50000,'Choose a smaller nonempty table.')
 rows=rows.map(row=>Array.from({length:max},(_,i)=>row[i]??''))
 let [h,...a]=rows,col=o.col-1
 if(o.col)check(col<max,'Choose a column in this table.')
 if(k==='xlsx2pdf')return print(rows.map((cells,i)=>({cells,heading:!i})))
 if(k==='xlscsv')return csv(rows)
 if(k==='tojson'){
  check(h.every(x=>String(x).trim())&&new Set(h.map(String)).size===h.length,'Headers must be unique and nonempty.')
  return json(a.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]]))))
 }
 if(k==='joinrows')for(const f of files.slice(1)){let [b,...more]=await table(f,k,o,action);check(json(h)===json(b),'Headers must match.');a.push(...more)}
 if(k==='dedup')a=[...new Map(a.map(r=>[json(r),r])).values()]
 if(k==='clean')[h,...a]=rows.map(row=>row.map(v=>typeof v==='string'?v.trim().replace(/\s+/g,' '):v))
 if(k==='sort')a.sort((a,b)=>String(a[col]).localeCompare(String(b[col]),undefined,{numeric:true})*(o.order==='Descending'?-1:1))
 if(k==='filter')a=a.filter(r=>String(r[col]).toLowerCase().includes(o.find.toLowerCase()))
 if(k==='transpose')return xlsx(h.map((_,i)=>rows.map(r=>r[i])))
 const numeric=v=>String(v).trim()!==''&&Number.isFinite(+v)
 if(k==='stats'){
  const b=a.map(r=>r[col]).filter(numeric).map(Number).sort((a,b)=>a-b),n=b.length
  check(n,'Select a numeric column.')
  const mean=b.reduce((a,b)=>a+b,0)/n
  return `Column  ${h[col]}\nCount  ${n}\nMean  ${mean}\nMedian  ${(b[Math.floor(n/2)]+b[Math.floor((n-1)/2)])/2}\nRange  ${b[0]} to ${b[n-1]}\nPopulation standard deviation  ${Math.sqrt(b.reduce((s,v)=>s+(v-mean)**2,0)/n)}`
 }
 if(k==='group'||k==='splitrows'){
  const g=new Map(),idx=k==='group'?o.group-1:col
  check(idx<max,'Choose a valid grouping column.')
  for(const r of a){if(!g.has(r[idx]))g.set(r[idx],[]);g.get(r[idx]).push(r)}
  if(k==='group')return xlsx([[h[idx],'Total'],...[...g].map(([k,a])=>[k,a.reduce((s,r)=>s+(numeric(r[col])?+r[col]:0),0)])])
  const z=new JSZip();let i=0;check(g.size&&g.size<=200,'Choose 1 to 200 groups.')
  for(const [k,r] of g)z.file(++i+'-'+String(k).replace(/[^\p{L}\d-]/gu,'_').slice(0,40)+'.csv',csv([h,...r]))
  return pack(z)
 }
 return xlsx([h,...a])
}

async function study(k,o,files){
 const f=files[0],s=o.text||'',a=lines(o.lines||s),words=s.trim().split(/\s+/).filter(Boolean)
 switch(k){
 case 'hash':return (await Promise.all(files.map(async f=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('')+'  '+f.name))).join('\n')
 case 'verify':{let [a,b]=await Promise.all(files.map(bytes));return a.length===b.length&&a.every((n,i)=>n===b[i])?'Identical file contents.':'These files differ.'}
 case 'count':return `Words  ${words.length}\nCharacters  ${[...s].length}\nNonempty lines  ${a.length}\nReading time  ${Math.ceil(words.length/o.speed*60)} seconds`
 case 'freq':{const counts=new Map();for(const w of s.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu)||[])counts.set(w,1+(counts.get(w)||0));return csv([['Word','Count'],...[...counts].sort((a,b)=>b[1]-a[1]).slice(0,o.limit)])}
 case 'cards':case 'minutes':{
  const rows=[k==='cards'?['Question','Answer']:['Owner','Task','Due'],...a.map(v=>v.split('|').map(x=>x.trim()))]
  check(rows.every(r=>r.length===rows[0].length&&r.every(Boolean)),'Check the number of fields separated by | in each line.')
  return k==='cards'?csv(rows):xlsx(rows)
 }
 case 'exam':{
  const [h,...rows]=readCSV(await f.text()),z=new JSZip(),i=h.indexOf('Question'),j=h.indexOf('Answer')
  check(i>=0&&j>=0&&rows.length,'Use Question and Answer as column names.')
  for(let [c,k] of [[i,'Questions'],[j,'Answer key']])z.file(k+'.txt',k+'\n\n'+rows.map((r,n)=>(n+1)+'. '+r[c]).join('\n\n'))
  return pack(z)
 }
 case 'average':{
  let total=0,w=0
  for(const row of a){let r=row.split(',');let [x,y]=r.map(Number);check(r.length===2&&r.every(x=>x.trim())&&x>=0&&x<=100&&y>0&&isFinite(y),'Use score (0 to 100), weight (>0).');total+=x*y;w+=y}
  return 'Weighted grade  '+(total/w).toFixed(2)+'%'
 }
 case 'attendance':{
  let {attended:x,held:y,target:t}=o;check(x<=y&&y>0,'Attended cannot exceed classes held.')
  return 'Current attendance  '+(100*x/y).toFixed(2)+'%\n'+(x*100>=t*y?'Target reached.':t===100?'Perfect attendance cannot be reached after a missed class.':'Attend the next '+Math.ceil((t*y-100*x)/(100-t))+' classes to reach '+t+'%.')
 }
 case 'plan':return csv([['Date','Topics'],...Array.from({length:o.days},(_,i)=>[new Date(Date.parse(o.date)+86400000*i).toISOString().slice(0,10),a.filter((_,j)=>j%o.days===i).join(' · ')||a[i%a.length]])])
 case 'textclean':return a.map(x=>x.normalize('NFC').replace(/\s+/g,' ')).join('\n')
 case 'unique':{let seen=new Set();return a.filter(x=>{let k=x.toLowerCase();if(!seen.has(k)){seen.add(k);return true}}).join('\n')}
 case 'references':return a.sort((a,b)=>a.localeCompare(b)).join('\n')
 default:throw Error('Unsupported action.')
 }
}
function canvas(w,h,bg,options){
 check(w>0&&h>0&&w*h<=18000000&&Math.max(w,h)<=12500,'Image too large. Choose a smaller size or lower DPI.')
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h))
 if(bg){const g=c.getContext('2d',options);g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}
 return c
}
async function picture(f){
 let im=await createImageBitmap(f)
 check(im.width*im.height<33000000,'Choose an image below 33 megapixels.');return im
}
function fit(w,h,W,H){let k=Math.min(W/w,H/h);return [w*k,h*k]}
const encode=(c,format='png',q=.89)=>new Promise((resolve,reject)=>c.toBlob(b=>b&&b.type===types[format]?resolve(b):reject(Error('This format is unavailable. Try PNG.')),types[format],q))
async function insertPage(pdf,c,W,H,q=.9){
 const img=await pdf.embedJpg(await (await encode(c,'jpg',q)).arrayBuffer()),p=pdf.addPage([W,H])
 const [w,h]=fit(c.width,c.height,W,H)
 p.drawImage(img,{width:w,height:h,x:(W-w)/2,y:(H-h)/2})
 check(pdf.getPageCount()<=100,'Use up to 100 pages.');return p
}
async function smallerPhoto(im,quality,ratio,format='jpg'){
 const scale=Math.min(1,Math.sqrt(17990000/(im.width*im.height)),12490/Math.max(im.width,im.height),.08+ratio*1.6)
 const c=canvas(im.width*scale,im.height*scale,format==='jpg'?'white':null)
 try{
  const g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  g.drawImage(im,0,0,c.width,c.height)
  return await encode(c,format,.12+(quality-.12)*ratio)
 }finally{c.width=0}
}
async function sizeJob(id,o,f){
 const limit=o.targetBytes
 check(Number.isSafeInteger(limit)&&limit>0,'Invalid file size target.')
 if(id==='jpgsmall'){
  const im=await picture(f)
  try{
   const jpg=['jpg','jpeg'].includes(ext(f))&&new Uint8Array(await f.slice(0,2).arrayBuffer()).join(',')==='255,216'
   return await fitTarget(jpg?limit:Math.min(limit,f.size),r=>smallerPhoto(im,o.quality/100,r),jpg?f:null)
  }finally{im.close()}
 }
 if(id==='officezip'){
  const z=await archive(f)
  if(f.size<limit)return f
  const packed=await pack(z),small=packed.length<f.size?packed:f
  const photos=z.file(/^(word|ppt|xl)\/media\/[^/]+\.(?:jpe?g|png)$/i)
  if(lengthOf(small)<limit||!photos.length)return small
  return fitTarget(limit,async ratio=>{
   for(const entry of photos){
    const raw=await entry.async('uint8array')
    let im
    try{
     const format=/\.png$/i.test(entry.name)?'png':'jpg'
     im=await picture(new Blob([raw],{type:types[format]}))
     const encoded=await smallerPhoto(im,.9,ratio,format)
     z.file(entry.name,encoded.size<raw.length?await encoded.arrayBuffer():raw)
    }catch{z.file(entry.name,raw)}finally{im?.close()}
   }
   return pack(z)
  },small)
 }
 const small=await pdfJob('compact',o,[f])
 if(f.size<limit)return f
 if(id==='compact'||lengthOf(small)<limit)return small
 return readPDF(f,doc=>fitTarget(limit,async ratio=>{
  const pdf=await PDF.create()
  for(let n=1;n<=doc.numPages;n++){
   const page=await doc.getPage(n),{width:w,height:h}=page.getViewport({scale:1})
   const dpi=Math.min(36+(o.dpi-36)*Math.min(1,ratio*1.45),72*Math.sqrt(17990000/(w*h)),72*12490/Math.max(w,h))
   const c=await render(doc,n,dpi)
   try{await insertPage(pdf,c,w,h,.12+(o.quality/100-.12)*ratio)}finally{c.width=0}
  }
  return pdf.save()
 },small))
}
async function pictures(k,o,files){
 const z=new JSZip(),pdf=await PDF.create(),pages=[],fmt=o.format||(k==='jpgsmall'?'jpg':'png'),f=files[0]
 const grid=k==='contact'?canvas(320*o.cols,256*Math.ceil(files.length/o.cols),'white'):null
 for(let [i,file] of files.entries()){
  const im=await picture(file),w=im.width,h=im.height
  if(k==='imgmeta'){im.close();return json({format:ext(f),width:w,height:h,bytes:f.size,megapixels:w*h/1e6,aspectRatio:w/h})}
  let W=w,H=h
  if(['batch','imgsize'].includes(k))[W,H]=o.mode==='Exact'?[o.w,o.h]:fit(w,h,o.w,o.h)
  if(k==='imgcrop'){let [a,b]=o.ratio.split(':').map(Number);[W,H]=fit(a,b,w,h)}
  if(k==='imgturn'&&o.angle!='180')[W,H]=[h,w]
  if(k==='imgpad'){W+=2*o.pad;H+=2*o.pad}
  if(grid){let [x,y]=fit(w,h,300,236);grid.getContext('2d').drawImage(im,i%o.cols*320+(320-x)/2,Math.floor(i/o.cols)*256+(256-y)/2,x,y);im.close();continue}
  const c=canvas(W,H,o.color||(fmt==='jpg'||['imgpdf','pptphoto','docpic','imgdiff'].includes(k)?'white':null)),g=c.getContext('2d',{willReadFrequently:true})
  g.save();g.translate(c.width/2,c.height/2)
  if(k==='imgturn')g.rotate(Number(o.angle)*Math.PI/180)
  if(k==='mirror')g.scale(o.axis==='Horizontal'?-1:1,o.axis==='Vertical'?-1:1)
  const [dw,dh]=['batch','imgsize'].includes(k)?[c.width,c.height]:[w,h]
  g.imageSmoothingQuality='high';g.drawImage(im,-dw/2,-dh/2,dw,dh);g.restore();im.close()
  if(['scan','sharp','contrast','imgdiff'].includes(k)){
   let pixels=g.getImageData(0,0,w,h),d=pixels.data,raw=k==='sharp'?d.slice():null
   if(k==='imgdiff'){
    const b=await picture(files[1]);check(b.width===w&&b.height===h,'Use two images of the same dimensions.');g.fillStyle='white';g.fillRect(0,0,w,h);g.drawImage(b,0,0);b.close();raw=g.getImageData(0,0,w,h).data
   }
   for(let j=0;j<d.length;j+=4){
    if(k==='scan')d[j]=d[j+1]=d[j+2]=d[j]*.299+d[j+1]*.587+d[j+2]*.114<o.level?0:255
    else for(let l=j;l<j+3;l++){
     if(k==='sharp'&&j>=4*w&&j<d.length-4*w&&j%(4*w)>0&&j%(4*w)<4*w-4)d[l]+=o.amount/100*(raw[l]-(raw[l-4]+raw[l+4]+raw[l-w*4]+raw[l+w*4])/4)
     if(k==='contrast')d[l]=(d[l]*o.light/100-128)*o.contrast/100+128
     if(k==='imgdiff')d[l]=Math.abs(d[l]-raw[l])
    }
   }
   g.putImageData(pixels,0,0)
  }
  if(k==='imgpdf')await insertPage(pdf,c,...(o.mode==='A4'?[595,842]:o.mode==='Letter'?[612,792]:[w*.75,h*.75]))
  else if(k==='batch')z.file((i+1)+'.png',await (await encode(c)).arrayBuffer())
  else if(['pptphoto','docpic'].includes(k))pages.push({pic:c.toDataURL('image/jpeg',.91),w,h,caption:file.name})
  else return encode(c,fmt,(o.quality||92)/100)
  c.width=0
 }
 if(grid)return encode(grid)
 if(k==='imgpdf')return pdf.save()
 if(k==='docpic')return word([{title:o.title},...pages])
 if(k==='pptphoto')return slides(o.ratio,pages)
 return pack(z)
}
async function word(blocks){
 if(!window.docx)await script(new URL('./assets/docx.js',import.meta.url).href)
 const {Document,Paragraph,HeadingLevel,ImageRun,Packer}=window.docx
 let i=0,children=[]
 for(const b of blocks){
  if(b.pic){
   let [width,height]=fit(b.w,b.h,578,735)
   // The bundled DOCX writer otherwise restarts wp:docPr at 1 for each ImageRun.
   const id=++i
   const image=new ImageRun({type:'jpg',data:b.pic,transformation:{width,height},
    altText:{id,name:'Picture '+id,description:wordText(b.caption||'Page '+id)}})
   children.push(new Paragraph({pageBreakBefore:id>1,children:[image]}))
   if(b.caption)children.push(new Paragraph({text:wordText(b.caption)}))
  }else if(b.title)children.push(new Paragraph({text:wordText(b.title),heading:HeadingLevel.HEADING_1}))
  else children.push(new Paragraph({text:wordText(b)}))
 }
 return Packer.toBlob(new Document({creator:'PDFWITHLOVE',sections:[{children}]}))
}
async function slides(ratio,blocks){
 let P=(await import('./assets/slides.mjs')).default,p=new P()
 const [width,height]=Array.isArray(ratio)?ratio:({'4:3':[10,7.5],'16:10':[12,7.5],'1:1':[9,9],'9:16':[7.5,13.333],'A4 portrait':[8.27,11.69]})[ratio]||[13.333,7.5]
 p.defineLayout({name:'CUSTOM',width,height});p.layout='CUSTOM';p.author='PDFWITHLOVE'
 check(blocks.length&&blocks.length<=100,'Choose between 1 and 100 slides.')
 for(const b of blocks){
  const slide=p.addSlide()
  if(b.pic){let [w,h]=fit(b.w,b.h,width,height);slide.addImage({data:b.pic,x:(width-w)/2,y:(height-h)/2,w,h});continue}
  const [title,...body]=String(b).trim().split(/\r?\n/)
  slide.addText(title,{x:.6,y:.52,w:width-1.2,h:1.04,fontSize:32,bold:true,color:'174838',fit:'shrink'})
  slide.addText(body.join('\n'),{x:.6,y:1.7,w:width-1.2,h:height-2.2,fontSize:21,color:'243D37',valign:'top',fit:'shrink'})
 }
 return p.write({outputType:'blob'})
}
function wrap(g,text,max){
 let row='',out=[]
 for(const word of String(text).split(/(\s+)/)){
  if(g.measureText(row+word).width<=max){row+=word;continue}
  if(row.trim())out.push(row.trimEnd());row=''
  for(const c of word.trimStart()){
   if(row&&g.measureText(row+c).width>max){out.push(row);row=''}
   row+=c
  }
 }
 out.push(row);return out
}
// Draw supported Office lines once as visible PDF text. The editor can then
// omit the original glyph operators without repainting a table or picture.
const officeFonts=new WeakMap()
function officeText(pdf,layer,g,text,x,top,size){
 if(!text.trim())return
 const bold=/bold|[6-9]00 /.test(g.font),italic=/italic|oblique/.test(g.font)
 const family=/times|georgia/i.test(g.font)?'Times':/courier|mono/i.test(g.font)?'Courier':'Helvetica'
 const variant=family==='Times'&&!bold&&!italic?'Roman':(bold?'Bold':'')+(italic?(family==='Times'?'Italic':'Oblique'):'')
 const name=StandardFonts[family+variant]
 if(!officeFonts.has(pdf))officeFonts.set(pdf,new Map())
 const fonts=officeFonts.get(pdf)
 if(!fonts.has(name))fonts.set(name,pdf.embedStandardFont(name))
 const font=fonts.get(name)
 let width
 try{width=font.widthOfTextAtSize(text,1)}catch{
  // Keep scripts outside WinAnsi visible using the browser's own type shaping.
  g.fillText(text,x,top)
  return
 }
 if(!(width>0))return
 const adjusted=Math.min(size*1.15,g.measureText(text).width/width)
 const color=rgb(...g.fillStyle.slice(1).match(/../g).map(v=>parseInt(v,16)/255))
 layer.push([text,{font,x,y:g.canvas.height/2-top-size*.86,size:adjusted,color}])
}
async function print(blocks,dims={}){
 const pdf=await PDF.create(),W=dims.w||595,H=dims.h||842,L=dims.left??48,R=dims.right??48,T=dims.top??48,B=dims.bottom??48,width=W-L-R
 check(width>80&&H-T-B>100,'Margins leave too little space on the page.')
 const latin=dims.selectable?null:await pdf.embedFont(StandardFonts.Helvetica)
 let c,g,y,ink=false,layer=[],images=[]
 function start(){c=canvas(W*2,H*2,'white');g=c.getContext('2d');g.scale(2,2);g.textBaseline='top';y=T}
 function draw(s,x,top,size){
  if(dims.selectable)return officeText(pdf,layer,g,s,x,top,size)
  g.fillText(s,x,top)
  if(s.trim()&&/^[\x20-\x7e\u00a0-\u00ff\u2013-\u2014\u2018\u2019\u201c\u201d]+$/.test(s)){
   const adjusted=g.measureText(s).width/latin.widthOfTextAtSize(s,1)
   if(isFinite(adjusted)&&adjusted>0)layer.push([s,{font:latin,size:adjusted,x,y:H-top-size*.86,opacity:0}])
  }
 }
 async function page(){
  const p=await insertPage(pdf,c,W,H,.95)
  for(const [s,opt] of layer)p.drawText(s,opt)
  // Keep pictures as distinct objects so they can be selected after reopening.
  for(const {img,x,top,w,h} of images){
   let image
   if(img.type==='image/png')image=await pdf.embedPng(await img.arrayBuffer())
   else if(img.type==='image/jpeg')image=await pdf.embedJpg(await img.arrayBuffer())
   else{
    const im=await picture(img),temp=canvas(im.width,im.height)
    try{
     temp.getContext('2d').drawImage(im,0,0)
     image=await pdf.embedPng(await (await encode(temp)).arrayBuffer())
    }finally{im.close();temp.width=0}
   }
   p.drawImage(image,{x,y:H-top-h,width:w,height:h})
  }
  images=[];layer=[];c.width=0;start()
 }
 start()
 for(let b of blocks){
  if(b.pageBreak&&y>T)await page()
  if(b.image){
   let im=await picture(b.image),[w,h]=fit(im.width,im.height,Math.min(width,b.width||width),H-T-B)
   if(y+h>H-B&&y>T)await page()
   g.drawImage(im,L,y,w,h);im.close();y+=h+7;ink=true;continue
  }
  if(b.cells){
   let cols=b.cells.length;if(!cols)continue
   check(cols<=14,'For a readable PDF, use up to 14 columns.')
   const cw=dims.gridScale?124*dims.gridScale:width/cols,font=(b.heading?'bold ':'')+(cols>7?8:10)+'px Arial'
   g.font=font;const parts=b.cells.map(s=>wrap(g,s,cw-10)),n=Math.max(...parts.map(a=>a.length))
   for(let pos=0;pos<n;){
    const minHeight=Math.max(23,(dims.gridScale||0)*35)
    if(y+minHeight>H-B)await page()
    if(!pos&&b.images){
     const scale=Math.min(.75,cw/124)
     const needed=b.images.reduce((n,pic)=>Math.max(n,(pic.dy+pic.h)*scale),0)
     if(y>T&&y+needed>H-B&&needed<=H-B-T)await page()
     for(const pic of b.images){
      const x=Math.max(L,L+pic.index*cw+pic.dx*scale)
      const top=Math.max(T,y+pic.dy*scale)
      const factor=Math.min(scale,(W-R-x)/pic.w,(H-B-top)/pic.h)
      if(factor>0)images.push({img:pic.img,x,top,w:pic.w*factor,h:pic.h*factor})
     }
    }
    let take=Math.min(n-pos,Math.max(1,Math.floor((H-B-y-10)/13))),h=Math.max(minHeight,10+take*13)
    g.font=font;g.lineWidth=.6;g.strokeStyle='#b4c4c2'
    if(!b.blank)parts.forEach((lines,i)=>{let x=L+i*cw;g.fillStyle=b.heading?'#e4efec':'#fff';g.fillRect(x,y,cw,h);g.strokeRect(x,y,cw,h);g.fillStyle='#192924';lines.slice(pos,pos+take).forEach((line,j)=>draw(line,x+5,y+5+j*13,cols>7?8:10))})
    y+=h;pos+=take;ink=true
   }
   continue
  }
  let size=Math.min(80,Math.max(6,b.size||(b.heading?19:11.5))),font=(b.italic?'italic ':'')+(b.bold||b.heading?'bold ':'')+size+'px '+(b.font||'Arial')+',sans-serif'
  g.font=font
  for(const para of (b.text||'').split('\n'))for(const row of wrap(g,para,width)){
   if(y+size*1.32>H-B)await page()
   g.font=font;g.fillStyle=b.color||'#15191e'
   const gap=width-g.measureText(row).width
   draw(row,L+(b.align==='center'?gap/2:b.align==='right'?gap:0),y,size)
   y+=size*1.32;if(row.trim())ink=true
  }
  y+=b.heading?10:5
 }
 check(ink,'No printable text, images or tables were found.')
 await page();c.width=0;return pdf.save()
}

const textOf=(x,tag)=>all(x,tag).map(val).join('')
const tableRows=x=>all(x,'w:tr').map(r=>all(r,'w:tc').map(c=>all(c,'w:p').map(p=>textOf(p,'w:t')).join(' ')))
const styleName=p=>at(first(p,'w:pStyle'),'w:val')||''
const colorOf=s=>/^[a-f\d]{6}$/i.test(s)?'#'+s:undefined
async function officeImage(z,links,shape){
 const path=links[at(first(shape,'a:blip'),'r:embed')]
 if(!path||!/\.(jpe?g|png|bmp|webp)$/i.test(path)||!z.file(path))return
 return new Blob([await z.file(path).async('uint8array')],{type:'image/'+path.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')})
}
async function printDoc(z,doc){
 const blocks=[],links=await rels(z,'word/document.xml')
 const size=first(doc,'w:pgSz'),m=first(doc,'w:pgMar'),dims={selectable:true,w:+at(size,'w:w')/20,h:+at(size,'w:h')/20}
 for(const x of ['left','right','top','bottom'])if(at(m,'w:'+x))dims[x]=Math.max(0,+at(m,'w:'+x)/20)
 for(const p of first(doc,'w:body').elements){
  if(p.name==='w:tbl'){tableRows(p).forEach((cells,i)=>blocks.push({cells,heading:i===0}));continue}
  if(p.name!=='w:p')continue
  const prop=child(first(p,'w:r'),'w:rPr'),style=styleName(p),heading=/^(title|heading)/i.test(style)
  let text='',pageBreak=!!first(p,'w:pageBreakBefore')
  for(const r of all(p,'w:r'))for(const n of r.elements){
   if(n.name==='w:t')text+=val(n)
   if(n.name==='w:tab')text+='    '
   if(n.name==='w:br'){if(at(n,'w:type')==='page'){if(text)blocks.push({text});text='';pageBreak=true}else text+='\n'}
  }
  const drawings=all(p,'w:drawing')
  if(text||!drawings.length)blocks.push({text,heading,pageBreak,align:at(first(p,'w:jc'),'w:val'),font:at(first(prop,'w:rFonts'),'w:ascii')?.replace(/[^a-zA-Z0-9 ]/g,''),size:Number(at(first(prop,'w:sz'),'w:val'))/2||(/heading2/i.test(style)?15:undefined),bold:!!child(prop,'w:b'),italic:!!child(prop,'w:i'),color:colorOf(at(child(prop,'w:color'),'w:val'))})
  for(let pic of drawings){const image=await officeImage(z,links,pic);if(image)blocks.push({image,width:+at(first(pic,'wp:extent'),'cx')/12700})}
 }
 return print(blocks,dims)
}
function editRuns(xml,slide,idx,id,o,items){
 const tag=slide?'a:':'w:'
 all(xml,tag+'p').forEach((p,i)=>{
  let j=0,boundary=0
  for(const r of all(p,tag+'r'))for(const n of r.elements||[]){
   if(n.name!==tag+'t'){
    if(['w:tab','w:br','w:cr','w:drawing','w:fldChar','w:pict','w:sym'].includes(n.name))boundary++
    continue
   }
   const key=idx+'.'+i+'.'+j++,text=val(n),e=o.edits?.[key],prop=child(r,tag+'rPr')
   const flag=s=>slide?at(prop,s)==='1':!!child(prop,'w:'+s)&&at(child(prop,'w:'+s),'w:val')!=='0'
   if(text)items.push({key,text,line:i+':'+boundary,bold:flag('b'),italic:flag('i'),size:(slide?Number(at(prop,'sz'))/100:Number(at(child(prop,'w:sz'),'w:val'))/2)||'',font:slide?at(child(prop,'a:latin'),'typeface'):at(child(prop,'w:rFonts'),'w:ascii'),color:colorOf(slide?at(first(prop,'a:srgbClr'),'val'):at(child(prop,'w:color'),'w:val'))})
   if(id==='docclean')set(n,text.replace(/[ \t]+/g,' '))
   if(['docfind','pptfind'].includes(id))set(n,text.split(o.find).join(o.replace))
   const change=id==='docfont'?o:e
   if(!change)continue
   if(e){set(n,slide?e.text:wordText(e.text));if(!slide)(n.attributes??={})['xml:space']='preserve'}
   const pr=ensure(r,tag+'rPr',{},true)
   for(const [k,n] of [['bold','b'],['italic','i']])if(change[k]!=null){
    if(slide)pr.attributes[n]=change[k]?'1':'0'
    else ensure(pr,'w:'+n,{'w:val':change[k]?'1':'0'})
   }
   if(change.size){check(+change.size>0&&+change.size<=300,'Choose a size from 1 to 300.');if(slide)pr.attributes.sz=Math.round(+change.size*100);else ensure(pr,'w:sz',{'w:val':Math.round(+change.size*2)})}
   if(change.font){if(slide)ensure(pr,'a:latin',{typeface:change.font});else ensure(pr,'w:rFonts',{'w:ascii':change.font,'w:hAnsi':change.font})}
   if(change.color){
    if(slide)ensure(pr,'a:solidFill',{},true).elements=[el('a:srgbClr',{val:change.color.slice(1)})]
    else ensure(pr,'w:color',{'w:val':change.color.slice(1)})
   }
   if(!slide)orderRunProperties(pr)
  }
  if(id==='docclean')ensure(ensure(p,'w:pPr',{},true),'w:spacing',{'w:after':20*o.space})
 })
}
async function office(id,o,files,action){
 const f=files[0],z=await archive(f),out=new JSZip(),items=[]
 if(id==='docimgs'){
  let i=0
  for(let path of Object.keys(z.files))if(/^(word|ppt|xl)\/media\/[^/]+\.(png|jpg|jpeg|gif|bmp|webp|tif|tiff|emf|wmf|mp3|mp4)$/i.test(path))out.file('media-'+(++i)+'.'+path.split('.').pop(),await z.file(path).async('uint8array'))
  check(i,'No supported embedded media found.');return pack(out)
 }
 if(id==='officeprops'){const p='docProps/core.xml',xml=await read(z,p);first(xml,'cp:coreProperties').elements=[];save(z,p,xml);return pack(z)}
 if(id==='officezip'){const buf=await pack(z);return buf.length<f.size?buf:f}
 if(ext(f)==='pptx')return slideTask(z,id,o,action)
 const path='word/document.xml',doc=await read(z,path),paras=all(doc,'w:p')
 if(id==='docx2pdf')return printDoc(z,doc)
 if(id==='doctxt')return paras.map(p=>textOf(p,'w:t')).join('\n')
 if(id==='docoutline')return paras.filter(p=>/^heading/i.test(styleName(p))).map(p=>'#'.repeat(Math.min(6,+styleName(p).match(/\d+/)?.[0]||1))+' '+textOf(p,'w:t')).join('\n')
 if(id==='doctables'){const tables=all(doc,'w:tbl');check(tables.length,'No tables found.');tables.forEach((t,i)=>out.file('Table-'+(i+1)+'.csv',csv(tableRows(t))));return pack(out)}
 if(id==='docmargin')for(let part of all(doc,'w:sectPr'))ensure(part,'w:pgMar',Object.fromEntries(['top','bottom','left','right'].map(k=>['w:'+k,Math.round(o.mm*1440/25.4)])))
 if(id==='docappend'){
  const b=first(doc,'w:body'),sect=child(b,'w:sectPr')
  const add=[o.title,...o.body.split('\n')].map((s,i)=>{
   const p=el('w:p')
   if(i===0){const pr=ensure(p,'w:pPr');ensure(pr,'w:pStyle',{'w:val':'Heading1'});ensure(pr,'w:pageBreakBefore')}
   set(ensure(ensure(p,'w:r'),'w:t'),s);return p
  })
  b.elements.splice(sect?b.elements.indexOf(sect):b.elements.length,0,...add)
 }
 if(id==='docletter'){
  const [h,...rows]=readCSV(await files[1].text()),nodes=all(doc,'w:t'),original=nodes.map(val)
  check(rows.length&&rows.length<=50,'Use at most 50 letters.')
  let i=0
  for(let row of rows){
   nodes.forEach((n,j)=>set(n,original[j].replace(/\{\{([^}]+)\}\}/g,(m,k)=>row[h.indexOf(k)]??m)))
   save(z,path,doc);out.file('Letter-'+(++i)+'.docx',await pack(z))
  }
  return pack(out)
 }
 if(id==='docedit'&&o.edits){
  const original=[]
  editRuns(doc,false,0,id,{},original)
  o={...o,edits:wordChanges(wordLines(original),o.edits)}
 }
 editRuns(doc,false,0,id,o,items)
 if(id==='docedit'&&action==='inspect')await textLinks(z,path,doc,items)
 const repairedDrawings=repairWordDrawings(all(doc,'wp:docPr'))
 if(action==='inspect')return {items:wordLines(items),layout:await wordLayout(doc,z),repairedDrawings}
 if(id==='docedit'){
  await patchPictures(z,path,doc,o.edits,0)
  await officeMarks(z,path,doc,o.edits)
  await textLinks(z,path,doc,items,o.edits)
 }
 save(z,path,doc);return pack(z)
}
function slideTable(table,x,y,w,h,draw,g){
 const cols=all(table,'a:gridCol').map(col=>Number(at(col,'w'))||1)
 const rows=all(table,'a:tr'),width=cols.reduce((a,b)=>a+b,0)
 const height=rows.reduce((sum,row)=>sum+(Number(at(row,'h'))||1),0)
 if(!cols.length||!rows.length)return 0
 let top=y,used=0
 for(const row of rows){
  let left=x
  const rh=h*(Number(at(row,'h'))||1)/height
  for(const [i,cell] of all(row,'a:tc').entries()){
   if(i>=cols.length)break
   const cw=w*cols[i]/width
   const fill=first(child(cell,'a:tcPr'),'a:solidFill')
   g.fillStyle=colorOf(at(first(fill,'a:srgbClr'),'val'))||'#ffffff'
   g.fillRect(left,top,cw,rh)
   g.strokeStyle='#aeb6c4';g.lineWidth=.5;g.strokeRect(left,top,cw,rh)
   draw(cell,left,top,cw,Math.max(6,Math.min(14,rh*.6)))
   left+=cw;used++
  }
  top+=rh
 }
 return used
}
async function drawSlide(z,doc,links,pdf,W,H){
 const c=canvas(W*2,H*2,colorOf(at(first(first(doc,'p:bg'),'a:srgbClr'),'val'))||'white'),g=c.getContext('2d')
 g.scale(2,2);g.textBaseline='top';let count=0;const layer=[]
 function drawText(shape,x,y,w,defaultSize){
  let top=y+4
  for(let p of all(shape,'a:p')){
   const pr=first(p,'a:rPr')||first(p,'a:defRPr'),size=+at(pr,'sz')/100||defaultSize
   g.font=(at(pr,'i')==='1'?'italic ':'')+(at(pr,'b')==='1'?'bold ':'')+size+'px Arial'
   g.fillStyle=colorOf(at(first(pr,'a:srgbClr'),'val'))||'#202830'
   let text=textOf(p,'a:t');if(text)count++
   const align=at(child(p,'a:pPr'),'algn')
   for(const line of wrap(g,text,w-8)){
    const extra=Math.max(0,w-10-g.measureText(line).width)
    const left=x+5+(align==='ctr'?extra/2:align==='r'?extra:0)
    officeText(pdf,layer,g,line,left,top,size)
    top+=size*1.2
   }
  }
 }
 for(const shape of first(doc,'p:spTree').elements){
  const pos=first(shape,'a:off'),box=first(shape,'a:ext')
  const x=+at(pos,'x')/12700||0,y=+at(pos,'y')/12700||0,w=+at(box,'cx')/12700||W,h=+at(box,'cy')/12700||H
  if(shape.name==='p:pic'){let f=await officeImage(z,links,shape);if(f){let im=await picture(f);g.drawImage(im,x,y,w,h);im.close();count++}}
  if(shape.name==='p:graphicFrame'){
   const table=first(shape,'a:tbl')
   if(table)count+=slideTable(table,x,y,w,h,drawText,g)
  }
  if(shape.name!=='p:sp')continue
  const fill=colorOf(at(first(child(child(shape,'p:spPr'),'a:solidFill'),'a:srgbClr'),'val'))
  if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
  drawText(shape,x,y,w,18)
 }
 if(!count&&['p:graphicFrame','p:pic','p:grpSp','p:cxnSp'].some(tag=>first(doc,tag)))throw Error('This slide contains unsupported graphics.')
 const page=await insertPage(pdf,c,W,H,.94);c.width=0
 for(const [text,options] of layer)page.drawText(text,options)
}
async function slideTask(z,id,o,action){
 const path='ppt/presentation.xml',deck=await read(z,path),rel=await rels(z,path),size=first(deck,'p:sldSz')
 const layouts=[],W=+at(size,'cx')/12700,H=+at(size,'cy')/12700,list=all(deck,'p:sldId'),items=[],texts=[],notes=[],handout=[],pdf=await PDF.create()
 check(list.length&&list.length<=100,'Choose a presentation with 1 to 100 slides.')
 if(id==='pptpick'){
  const order=pageList(o.slides,list.length)
  check(order.length===new Set(order).size,'Use each slide number once.')
  first(deck,'p:sldIdLst').elements=order.map(i=>list[i]);save(z,path,deck);return pack(z)
 }
 for(const [i,s] of list.entries()){
  const file=rel[at(s,'r:id')],doc=await read(z,file),links=await rels(z,file)
  if(id==='pptx2pdf'){await drawSlide(z,doc,links,pdf,W,H);continue}
  const block=all(doc,'a:p').map(p=>textOf(p,'a:t')).filter(Boolean).join('\n')
  texts.push('Slide '+(i+1)+'\n'+block)
  const notePath=Object.values(links).find(v=>v.startsWith('ppt/notesSlides/notesSlide'))
  let note=''
  if(notePath&&z.file(notePath)){
   const nx=await read(z,notePath)
   for(const sp of all(nx,'p:sp'))if(at(first(sp,'p:ph'),'type')==='body'){
    note+=all(sp,'a:p').map(p=>textOf(p,'a:t')).join('\n')
    if(id==='pptclear')all(sp,'a:t').forEach(t=>set(t,''))
   }
   if(id==='pptclear')save(z,notePath,nx)
  }
  notes.push('Slide '+(i+1)+'\n'+(note||'No notes'))
  handout.push({title:'Slide '+(i+1)},...block.split('\n'));if(o.notes==='Include'&&note)handout.push(...note.split('\n'))
  if(action==='inspect')layouts.push(await slideLayout(doc,W,H,z,links))
  editRuns(doc,true,i,id,o,items)
  if(id==='pptbg')ensure(first(doc,'p:cSld'),'p:bg',{},true).elements=[el('p:bgPr',{},[el('a:solidFill',{},[el('a:srgbClr',{val:o.color.slice(1)})])])]
  if(['pptpage','ppttag'].includes(id)){
   const n=Math.max(1,...all(doc,'p:cNvPr').map(e=>+at(e,'id')))+1
   const label=id==='ppttag'?o.text:String(o.start+i)
   const shape=parse(`<p:sp><p:nvSpPr><p:cNvPr id="${n}" name="PDFWITHLOVE ${n}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="254000" y="${Math.round((H-33)*12700)}"/><a:ext cx="${Math.round((W-40)*12700)}" cy="340000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr algn="r"/><a:r><a:rPr sz="1300"><a:solidFill><a:srgbClr val="${o.color?.slice(1)||'313D43'}"/></a:solidFill></a:rPr><a:t>${escape(label)}</a:t></a:r></a:p></p:txBody></p:sp>`)
   first(doc,'p:spTree').elements.push(shape.elements[0])
  }
  if(id==='pptedit'){
   await patchPictures(z,file,doc,o.edits,i)
   await officeMarks(z,file,doc,o.edits,i)
   await textLinks(z,file,doc,items,o.edits,i)
  }
  save(z,file,doc)
 }
 if(action==='inspect')return {items,layouts}
 if(id==='ppttxt')return texts.join('\n\n')
 if(id==='pptnotes')return notes.join('\n\n')
 if(id==='pptword')return word(handout)
 if(id==='pptx2pdf')return pdf.save()
 return pack(z)
}

// Reuse the PDF.js code across preview, thumbnails and downloads in this tab.
// Each loading task still owns and destroys its own document.
let pdfWorker
export async function readPDF(f,fn,password,compatibility=false){
 const lib=await import('./assets/pdf.min.mjs')
 lib.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',import.meta.url).href
 const assets=new URL('./assets/',import.meta.url).href
 if(!pdfWorker||pdfWorker.destroyed){
  pdfWorker=new lib.PDFWorker()
  const current=pdfWorker
  current.promise.catch(()=>{if(pdfWorker===current)pdfWorker=null})
 }
 const task=lib.getDocument({worker:pdfWorker,password,data:await bytes(f),standardFontDataUrl:(assets.startsWith('file:')?new URL(assets).pathname:assets)+'standard_fonts/',wasmUrl:assets+'wasm/',isEvalSupported:false,enableXfa:false,
  // A 600 dpi A4 scan exceeds 34 MP. Let PDF.js resize the decoded
  // image to a bounded surface instead of discarding common large scans.
  maxImageSize:64000000,canvasMaxAreaInBytes:32*1024*1024,
  // On retry avoid browser image decoders, worker canvases and native font loading.
  ...(compatibility?{isOffscreenCanvasSupported:false,isImageDecoderSupported:false,disableFontFace:true}:{})})
 try{const d=await task.promise;check(d.numPages<=100,'Use a PDF of up to 100 pages.');return await fn(d)}
 finally{await task.destroy()}
}
export async function render(doc,n,dpi){
 const p=await doc.getPage(n),v=p.getViewport({scale:dpi/72}),c=canvas(v.width,v.height,'white')
 await p.render({canvasContext:c.getContext('2d'),viewport:v,background:'#ffffff'}).promise
 p.cleanup();return c
}
function pageList(s,n){
 if(!s||s.trim().toLowerCase()==='all')return Array.from({length:n},(_,i)=>i)
 let out=[]
 for(let part of s.split(',')){
  const match=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
  check(match,'Use page numbers such as 1,3-5.')
  let a=+match[1],b=+(match[2]??a)
  check(a>0&&b>=a&&b<=n&&out.length+b-a<200,'Choose pages between 1 and '+n+'.')
  for(let i=a;i<=b;i++)out.push(i-1)
 }
 return out
}
async function readText(page){
 const a=(await page.getTextContent()).items.filter(i=>typeof i.str==='string')
 let s='',y
 for(const i of a){const next=i.transform[5];if(y!=null&&Math.abs(next-y)>3&&!s.endsWith('\n'))s+='\n';s+=i.str+(i.hasEOL?'\n':' ');y=next}
 return s.trim()
}
async function renderTask(id,o,f){
 return readPDF(f,async doc=>{
  const out=await PDF.create(),z=new JSZip(),blocks=[],rows=[id==='index'?['Page','Width (pt)','Height (pt)','Rotation','Words','Links']:id==='links'?['Page','Link or destination']:['Page','Author','Type','Comment']]
  let ratio,texts=[],keep=[]
  for(let n=1;n<=doc.numPages;n++){
   const p=await doc.getPage(n),{width:w,height:h}=p.getViewport({scale:1})
   ratio??=[w/72,h/72]
   if(['index','links','notes'].includes(id)){
    const anns=await p.getAnnotations(),links=anns.filter(a=>a.subtype==='Link')
    if(id==='index')rows.push([n,w,h,p.rotate,(await readText(p)).split(/\s+/).filter(Boolean).length,links.length])
    if(id==='links')for(let a of links)rows.push([n,a.url||a.unsafeUrl||json(a.dest)||''])
    if(id==='notes')for(let a of anns)if(a.contentsObj?.str)rows.push([n,a.titleObj?.str||'',a.subtype,a.contentsObj.str])
    continue
   }
   if(['compare','pdftxt'].includes(id)||o.mode?.startsWith('Editable')){
    const text=await readText(p);texts.push(text)
    if(id==='pdfdoc')blocks.push(...text.split('\n'),'')
    if(id==='pdfppt')blocks.push(text||'Slide '+n)
    continue
   }
   const c=await render(doc,n,id==='trimblank'?42:o.dpi||120)
   if(id==='pdfpics')z.file('Page-'+n+'.'+o.format,await (await encode(c,o.format)).arrayBuffer())
   else if(['pdfdoc','pdfppt'].includes(id))blocks.push({pic:c.toDataURL('image/jpeg',.93),w:c.width,h:c.height})
   else if(id==='trimblank'){
    let d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    if(d.some(x=>x<246))keep.push(n-1)
   }else{
    if(id==='graypdf'){let g=c.getContext('2d'),x=g.getImageData(0,0,c.width,c.height),d=x.data;for(let j=0;j<d.length;j+=4)d[j]=d[j+1]=d[j+2]=d[j]*.299+d[j+1]*.587+d[j+2]*.114;g.putImageData(x,0,0)}
    await insertPage(out,c,w,h,(o.quality||92)/100)
   }
   c.width=0
  }
  if(['index','links','notes'].includes(id))return csv(rows)
  if(texts.length)check(texts.some(t=>t.trim()),'No selectable text. Try Scan to text for printed English.')
  if(id==='pdftxt'||id==='compare')return texts.join('\n\n')
  if(id==='pdfdoc')return word(blocks)
  if(id==='pdfppt')return slides(ratio,blocks)
  if(id==='pdfpics')return pack(z)
  if(id==='trimblank')return selectPages(await PDF.load(await bytes(f)),keep)
  const data=await out.save()
  return id==='compress'&&data.length>=f.size?f:data
 })
}
async function selectPages(doc,indices){
 check(indices.length,'Keep at least one page.')
 const out=await PDF.create()
 for(const p of await out.copyPages(doc,indices))out.addPage(p)
 return out.save()
}
async function pdfJob(id,o,files){
 const f=files[0]
 if(['index','links','notes','pdftxt','pdfdoc','pdfppt','pdfpics','trimblank','graypdf','raster','compress','flatten'].includes(id))return renderTask(id,o,f)
 if(id==='compare'){
  const [a,b]=await Promise.all(files.map(async f=>(await renderTask(id,o,f)).split('\n')))
  let result=[]
  for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])result.push('Line '+(i+1)+'\n- '+(a[i]||'')+'\n+ '+(b[i]||''))
  return result.join('\n\n')||'Both text layers match.'
 }
 const load=async f=>{const pdf=await PDF.load(await bytes(f),{updateMetadata:false});check(pdf.getPageCount()<=100,'Use files of up to 100 pages.');return pdf}
 if(['merge','alternate'].includes(id)){
  const out=await PDF.create(),sets=[]
  for(const file of files){let d=await load(file);sets.push(await out.copyPages(d,d.getPageIndices()))}
  if(id==='merge')sets.flat().forEach(p=>out.addPage(p))
  else for(let i=0;i<Math.max(...sets.map(a=>a.length));i++)for(let s of sets)if(s[i])out.addPage(s[i])
  check(out.getPageCount()<=200,'Merge up to 200 pages at a time.');return out.save()
 }
 const doc=await load(f),indices=doc.getPageIndices(),n=indices.length,selected=pageList(o.pages,n),pages=doc.getPages()
 if(['order','extract','delete','reverse'].includes(id))return selectPages(doc,id==='reverse'?indices.reverse():id==='delete'?indices.filter(i=>!selected.includes(i)):selected)
 if(id==='split'||id==='evenodd'){
  const z=new JSZip()
  if(id==='split')for(let i=0;i<n;i+=o.count)z.file('Pages-'+(i+1)+'-'+Math.min(n,i+o.count)+'.pdf',await selectPages(doc,indices.slice(i,i+o.count)))
  else for(let i of [0,1])if(n>i)z.file(i?'Even.pdf':'Odd.pdf',await selectPages(doc,indices.filter(j=>j%2===i)))
  return pack(z)
 }
 if(id==='blank'){check(o.after<=n,'Choose an existing page.');let {width,height}=pages[Math.max(0,o.after-1)].getSize();doc.insertPage(o.after,[width,height])}
 if(id==='metadata'){doc.setAuthor(o.author);doc.setTitle(o.title);doc.setSubject(o.subject)}
 if(id==='wipe'){
  const ref=doc.context.trailerInfo.Info
  if(ref)doc.context.delete(ref)
  delete doc.context.trailerInfo.Info
  let meta=doc.catalog.get(key('Metadata'));if(meta)doc.context.delete(meta)
  doc.catalog.delete(key('Metadata'))
 }
 if(['nup','resize','cut'].includes(id)){
  const out=await PDF.create()
  let [W,H]=({letter:[612,792],legal:[612,1008],a3:[842,1191]})[o.paper]||[595,842],per=+o.per||1,p
  const cols=({1:1,2:2,3:3,4:2,6:3,8:4})[per]
  check(cols,'Choose an available page layout.')
  if(o.orientation==='Landscape'||[2,3,6,8].includes(per))[W,H]=[H,W]
  for(const [i,pg] of pages.entries()){
   check(pg.getRotation().angle===0,'Use upright pages or rasterize the PDF first.')
   const {width:w,height:h}=pg.getSize()
   if(id==='cut'){
    for(let j=0;j<2;j++){let page=out.addPage([w/2,h]);if(pg.node.Contents())page.drawPage(await out.embedPage(pg),{x:-j*w/2,y:0})}
    continue
   }
   if(i%per===0)p=out.addPage([W,H])
   if(!pg.node.Contents())continue
   let cw=W/cols,ch=H/(per/cols),[dw,dh]=fit(w,h,cw,ch)
   p.drawPage(await out.embedPage(pg),{x:(i%per%cols)*cw+(cw-dw)/2,y:H-Math.floor(i%per/cols)*ch-(ch+dh)/2,width:dw,height:dh})
  }
  return out.save()
 }
 let img,font
 if(id==='stamp')img=await (ext(files[1])==='png'?doc.embedPng(await bytes(files[1])):doc.embedJpg(await bytes(files[1])))
 if(['addtext','watermark','header','pagenum'].includes(id))font=await doc.embedFont(StandardFonts.Helvetica)
 const color=rgb(...(o.color||'#24332c').slice(1).match(/../g).map(v=>parseInt(v,16)/255))
 for(let i of new Set(selected)){
  const p=pages[i],{width:w,height:h}=p.getSize()
  if(id==='rotate')p.setRotation(degrees(p.getRotation().angle+Number(o.angle)))
  if(id==='crop'){let m=o.margin;check(2*m<Math.min(w,h),'Reduce the crop margin.');p.setCropBox(m,m,w-2*m,h-2*m)}
  if(img){let [width,height]=fit(img.width,img.height,Math.min(w-36,o.width),h-36);p.drawImage(img,{x:w-width-18,y:18,width,height})}
  if(font){
   const text=id==='pagenum'?String(o.start+i):o.text
   let size=o.size||(id==='watermark'?Math.min(66,(w*.78)/font.widthOfTextAtSize(text,1)):11)
   let width=font.widthOfTextAtSize(text,size)
   let x=o.x??(w-width)/2,y=id==='addtext'?h-o.y:id==='watermark'?h/2-size/3:o.side==='Top'?h-30:20
   check(x>=0&&x+width<=w&&y>=0&&y+size<=h,'Position or text falls outside the page. Reduce the text or size.')
   p.drawText(text,{font,x,y,color,size,opacity:(o.opacity??100)/100})
  }
  if(id==='sticky'){
   let ref=doc.context.register(doc.context.obj({Type:'Annot',Subtype:'Text',Rect:[25,h-55,45,h-35],Contents:PDFHexString.fromText(o.note),T:PDFHexString.fromText('PDFWITHLOVE'),Name:'Comment',Open:false}))
   p.node.addAnnot(ref)
  }
  if(['unlink','unannotate'].includes(id)){
   let a=p.node.Annots()
   if(a)for(let j=a.size()-1;j>=0;j--){const annot=a.lookup(j,PDFDict),sub=annot.get(key('Subtype'))?.toString()
    if(id==='unlink'?sub==='/Link':!['/Link','/Widget'].includes(sub))a.remove(j)}
  }
 }
 const data=await doc.save({useObjectStreams:true})
 return id==='compact'&&data.length>=f.size?f:data
}
// Only public English recognition data is cached. No document is stored.
let ocrLibrary
async function startOCR(language='eng',signal){
 const root=new URL('./assets/',import.meta.url).href
 if(!window.Tesseract){
  ocrLibrary??=script(root+'tesseract.min.js').catch(err=>{ocrLibrary=null;throw err})
  await ocrLibrary
 }
 // Only trained model files are fetched. No page pixels or text leave the device.
 const langs=['eng']
 const extras=language==='auto'?['hin','ben','asm']:['asm','hin','ben'].filter(x=>x===language)
 const models=await Promise.allSettled(extras.map(async code=>{
  const model=await fetch('https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0/'+code+'.traineddata',{
   signal:signal&&AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(10000)]):signal,
   referrerPolicy:'no-referrer',credentials:'omit',cache:'force-cache'})
  check(model.ok,'Language model unavailable.')
  const data=await bytes(model)
  check(data.length>100000&&data.length<15000000,'Invalid language data.')
  return {code,data}
 }))
 signal?.throwIfAborted()
 for(const result of models)if(result.status==='fulfilled')langs.push(result.value)
 return Tesseract.createWorker(langs.length===1?'eng':langs,1,{
  workerPath:root+'worker.min.js',workerBlobURL:false,langPath:root,
  corePath:root+'tesseract-core-lstm.js',gzip:false,cacheMethod:'write',cachePath:'pwl-eng-v1'
 })
}
// Page parts run sequentially. Share the model only for that page, then
// release it, including when a user closes the editor mid-scan.
export function ocrLanguage(text){
 if(/[ৰৱ]/u.test(text))return 'asm'
 if(/[\u0980-\u09ff]/u.test(text))return 'ben'
 if(/[\u0900-\u097f]/u.test(text))return 'hin'
 return 'auto'
}
export function pageScanner(signal,language='eng'){
 let worker,expanded=language!=='auto'
 const stop=()=>{worker?.terminate();worker=null}
 signal?.addEventListener('abort',stop,{once:true})
 return {
  async read(source,width,region=false){
   signal?.throwIfAborted()
   worker??=await startOCR(expanded?language:'eng',signal)
   if(signal?.aborted){stop();signal.throwIfAborted()}
   if(expanded)return detectWords(source,signal,region,width,worker)
   // Reuse the first pass. Only retry weak recognition with additional scripts.
   let certainty=0,letters=0
   const probe={
    setParameters:p=>worker.setParameters(p),
    async recognize(...args){
     const result=await worker.recognize(...args)
     const count=(result.data.text||'').replace(/\s/g,'').length
     certainty+=count*(result.data.confidence??0);letters+=count
     return result
    }
   }
   const initial=await detectWords(source,signal,region,width,probe)
   if(letters&&certainty/letters>=74)return initial
   signal?.throwIfAborted()
   try{
    const next=await startOCR('auto',signal)
    stop();worker=next;expanded=true
    if(signal?.aborted){stop();signal.throwIfAborted()}
    const retry=await detectWords(source,signal,region,width,worker)
    return retry.length?retry:initial
   }catch(e){signal?.throwIfAborted();return initial}
  },
  close(){signal?.removeEventListener('abort',stop);stop()}
 }
}
export async function detectWords(source,signal,region=false,wordWidth=0,shared=null,language='eng'){
 signal?.throwIfAborted()
 const worker=shared||await startOCR(language,signal)
 const stop=()=>worker.terminate()
 if(!shared)signal?.addEventListener('abort',stop,{once:true})
 try{
  signal?.throwIfAborted()
  const safeInk=d=>{
   let lightBg=0,n=d.length/4
   for(let i=0;i<d.length;i+=4)if(.299*d[i]+.587*d[i+1]+.114*d[i+2]>135)lightBg++
   const sampled=renderedInk(d)
   if(sampled){
    const [r,gr,b]=sampled.slice(1).match(/../g).map(x=>parseInt(x,16))
    const lum=.299*r+.587*gr+.114*b
    if(lightBg>n*.45&&lum>110)return '#171922'
    if(lightBg<=n*.45&&lum<140)return '#ffffff'
    return sampled
   }
   return lightBg>n*.45?'#171922':'#ffffff'
  }
  if(wordWidth&&!region)return await wordScan(source,worker,signal,safeInk,wordWidth)
  // Keep small crops sharp. A full page should not grow to 12 MP just
  // because the input is already a high-resolution scan.
  const budget=region?3200000:4500000
  const scale=Math.min(4,Math.sqrt(budget/(source.width*source.height)),Math.max(1,(region?2400:1700)/source.width))
  const c=canvas(source.width*scale,source.height*scale,'white')
  c.getContext('2d').drawImage(source,0,0,c.width,c.height)
  const g=c.getContext('2d',{willReadFrequently:true})
  const pixels=g.getImageData(0,0,c.width,c.height)
  // Suppress light pink/pastel decorative swirls while keeping dark/saturated red headings & black text.
  for(let i=0;i<pixels.data.length;i+=4){
   const r=pixels.data[i],gr=pixels.data[i+1],b=pixels.data[i+2]
   const hi=Math.max(r,gr,b),lo=Math.min(r,gr,b),lum=.299*r+.587*gr+.114*b
   const isLightPink=(r-gr>24&&r-b>24&&lum>142)
   if(lum>195||isLightPink||(hi-lo>38&&lum>142)){pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255}
   else if(hi-lo>35&&lum<=142){const v=Math.round(lum*.45);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v}
  }
  // Detect table rules BEFORE prepareScan erases grid lines so vRule/hRule accurately bound every cell.
  const cw=c.width,ch=c.height,minHKill=Math.max(90,cw*0.18),minVKill=Math.max(60,ch*0.12),minH=Math.max(50,cw*0.08),minV=Math.max(42,ch*0.025)
  const isDark=(x,y)=>{const i=(y*cw+x)*4;return pixels.data[i]<145&&pixels.data[i+1]<145&&pixels.data[i+2]<145}
  const isRulePx=(x,y)=>{const i=(y*cw+x)*4;return .299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2]<165}
  const isHRulePx=(x,y)=>isRulePx(x,y)||(y>0&&isRulePx(x,y-1))||(y+1<ch&&isRulePx(x,y+1))
  const isVRulePx=(x,y)=>isRulePx(x,y)||(x>0&&isRulePx(x-1,y))||(x+1<cw&&isRulePx(x+1,y))
  const killRule=new Uint8Array(cw*ch),vRule=new Uint8Array(cw*ch),hRule=new Uint8Array(cw*ch)
  for(let y=0;y<ch;y++){
   let run=0,start=-1,gap=0
   for(let x=0;x<=cw;x++){
    if(x<cw&&isHRulePx(x,y)){if(start<0)start=x;run=x-start+1;gap=0}
    else if(start>=0&&x<cw&&gap<3){gap++}
    else{if(run>=minH)for(let k=start;k<start+run;k++){hRule[y*cw+k]=1;if(run>=minHKill&&isDark(k,y))killRule[y*cw+k]=1}start=-1;run=0;gap=0}
   }
  }
  for(let x=0;x<cw;x++){
   let run=0,start=-1,gap=0
   for(let y=0;y<=ch;y++){
    if(y<ch&&isVRulePx(x,y)){if(start<0)start=y;run=y-start+1;gap=0}
    else if(start>=0&&y<ch&&gap<3){gap++}
    else{if(run>=minV)for(let k=start;k<start+run;k++){vRule[k*cw+x]=1;if(run>=minVKill&&isDark(x,k))killRule[k*cw+x]=1}start=-1;run=0;gap=0}
   }
  }
  prepareScan(pixels.data,c.width,c.height)
  for(let p=0;p<cw*ch;p++)if(killRule[p]){const i=p*4;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255}
  g.putImageData(pixels,0,0)
  const grid=hRule.includes(1)&&vRule.includes(1)
  const recognizePage=async mode=>{
   signal?.throwIfAborted()
   await worker.setParameters({tessedit_pageseg_mode:mode})
   const {data}=await worker.recognize(c,{},{blocks:true,text:true})
   signal?.throwIfAborted()
   return data
  }
  const initial=await recognizePage(region?'7':grid?'6':'3')
  let words=scanLines(initial)
  if(!region){
   // Tall letter stems can look like a cell border on a high resolution scan.
   // Only reject a word when a divider extends beyond the glyphs.
   const hasVRule=(x1,x2,y1,y2,strict=false,overhang=0)=>{
    const xs=Math.max(0,Math.floor(x1)),xe=Math.min(cw,Math.ceil(x2))
    const ys=Math.max(0,Math.floor(y1)),ye=Math.min(ch,Math.ceil(y2)),span=Math.max(1,ye-ys)
    for(let x=xs;x<xe;x++){
     let hits=0
     for(let y=ys;y<ye;y++)if(vRule[y*cw+x]||(!strict&&isDark(x,y)))hits++
     if(hits<span*.65)continue
     if(!overhang||vRule[(ys-overhang)*cw+x]||vRule[(ye+overhang)*cw+x])return true
    }
    return false
   }
   const hasHRule=(x1,x2,y1,y2)=>{
    const xs=Math.max(0,Math.floor(x1)),xe=Math.min(cw,Math.ceil(x2))
    const ys=Math.max(0,Math.floor(y1)),ye=Math.min(ch,Math.ceil(y2)),span=Math.max(1,xe-xs)
    for(let y=ys;y<ye;y++){
     let hits=0
     for(let x=xs;x<xe;x++)if(hRule[y*cw+x])hits++
     if(hits>=span*0.6)return true
    }
    return false
   }
   const hasKillV=(x1,x2,y1,y2)=>{
    const xs=Math.max(0,Math.floor(x1)),xe=Math.min(cw,Math.ceil(x2))
    const ys=Math.max(0,Math.floor(y1)),ye=Math.min(ch,Math.ceil(y2)),span=Math.max(1,ye-ys)
    for(let x=xs;x<xe;x++){let hits=0;for(let y=ys;y<ye;y++)if(killRule[y*cw+x])hits++;if(hits>=span*0.65)return true}
    return false
   }
   // Filter out multi-row or rule-crossing boxes BEFORE merging passes so they never block valid PSM 11/6 detections.
   const cleanPass=(list,refH)=>{
    const hs=list.map(w=>w.h).sort((a,b)=>a-b),medH=refH||hs[Math.floor(hs.length/2)]||16
    return {medH,items:list.filter(w=>{
     if(w.h>medH*2.4)return false
     if(w.w>w.h*18&&/https?:|www\.|[/?=.%#]/i.test(w.text))return true
     const iy1=w.y+w.h*0.35,iy2=w.y+w.h*0.65
     const hitH=w.w>8&&hasHRule(w.x+2,w.x+w.w-2,iy1,iy2)
     const hitV=grid&&w.w>12&&hasVRule(w.x+4,w.x+w.w-4,w.y+2,w.y+w.h-2,true,Math.ceil(w.h*.18)+2)
     return !hitH&&!hitV
    })}
   }
   const rawCount=words.length,first=cleanPass(words,0)
   words=first.items
   const overlaps=(a,b)=>{
    const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))
    const iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))
    return ix*iy>0.45*b.w*b.h
   }
   // Use sparse recognition only when the first layout missed content.
   if(words.length<3||initial.confidence<65||words.length<rawCount*.85){
    const extra=cleanPass(scanLines(await recognizePage('11')),first.medH).items
    for(const s of extra){
     if(!words.some(w=>overlaps(w,s)||overlaps(s,w)))words.push(s)
    }
   }
   // Merge horizontal words on the same visual line within a cell, searching recent lines so other columns don't split a line.
   words.sort((a,b)=>Math.abs(a.y-b.y)<Math.min(a.h,b.h)*.5?a.x-b.x:a.y-b.y)
   const merged=[]
   for(const w of words){
    let target=null
    for(let i=merged.length-1;i>=0;i--){
     const prev=merged[i]
     if(w.y-prev.y>Math.max(prev.h,w.h)*2)break
     const sameLine=Math.min(prev.y+prev.h,w.y+w.h)-Math.max(prev.y,w.y)>Math.min(prev.h,w.h)*.4
     const gap=w.x-(prev.x+prev.w)
     const maxGap=Math.max(16,Math.min(prev.h,w.h)*1.45)
     if(sameLine&&gap>=-Math.min(prev.w,w.w)*.4&&gap<=maxGap&&!hasVRule(prev.x+prev.w,w.x,Math.max(prev.y,w.y),Math.min(prev.y+prev.h,w.y+w.h),true)){
      target=prev;break
     }
    }
    if(target){
     const gap=w.x-(target.x+target.w)
     const nx=Math.min(target.x,w.x),ny=Math.min(target.y,w.y)
     target.w=Math.max(target.x+target.w,w.x+w.w)-nx
     target.h=Math.max(target.y+target.h,w.y+w.h)-ny
     target.x=nx;target.y=ny
     target.text+=(gap>Math.max(2,target.h*.15)&&!(/(?:https?:|www\.)/i.test(target.text)&&gap<target.h*.7)?' ':'')+w.text
    }else merged.push({...w})
   }
   // Group stacked lines that share the exact same enclosed table cell without crossing any rule or column gap.
   const findCellBounds=t=>{
    const ys=Math.max(0,Math.floor(t.y+1)),ye=Math.min(ch,Math.ceil(t.y+t.h-1)),vSpan=Math.max(1,ye-ys)
    const xs=Math.max(0,Math.floor(t.x+1)),xe=Math.min(cw,Math.ceil(t.x+t.w-1)),hSpan=Math.max(1,xe-xs)
    const padX=Math.min(6,t.w*0.2),padY=Math.min(4,t.h*0.2)
    let cl=-1,cr=-1,ct=-1,cb=-1
    for(let x=Math.floor(t.x+padX);x>=0;x--){let hits=0;for(let y=ys;y<ye;y++)if(vRule[y*cw+x])hits++;if(hits>=vSpan*0.55){cl=x;break}}
    for(let x=Math.ceil(t.x+t.w-padX);x<cw;x++){let hits=0;for(let y=ys;y<ye;y++)if(vRule[y*cw+x])hits++;if(hits>=vSpan*0.55){cr=x;break}}
    for(let y=Math.floor(t.y+padY);y>=0;y--){let hits=0;for(let x=xs;x<xe;x++)if(hRule[y*cw+x])hits++;if(hits>=hSpan*0.55){ct=y;break}}
    for(let y=Math.ceil(t.y+t.h-padY);y<ch;y++){let hits=0;for(let x=xs;x<xe;x++)if(hRule[y*cw+x])hits++;if(hits>=hSpan*0.55){cb=y;break}}
    return(cl>=0&&cr>cl&&ct>=0&&cb>ct&&cb-ct<ch*0.25)?{cl,ct,cr,cb}:null
   }
   const cellGroups=[]
   for(const t of merged){
    const bounds=grid?findCellBounds(t):null
    const match=bounds&&cellGroups.find(g=>{
     if(!g.bounds)return false
     if(Math.abs(g.bounds.cl-bounds.cl)>4||Math.abs(g.bounds.cr-bounds.cr)>4||Math.abs(g.bounds.ct-bounds.ct)>4||Math.abs(g.bounds.cb-bounds.cb)>4)return false
     return g.lines.some(l=>{
      const xOverlap=Math.min(l.x+l.w,t.x+t.w)>Math.max(l.x,t.x)-12
      const vGap=Math.max(t.y-(l.y+l.h),l.y-(t.y+t.h))
      const minY=Math.min(l.y+l.h,t.y+t.h),maxY=Math.max(l.y,t.y)
      return xOverlap&&vGap<=Math.max(l.h,t.h)*1.6&&(maxY<=minY||!hasHRule(Math.max(l.x,t.x),Math.min(l.x+l.w,t.x+t.w),minY,maxY))
     })
    })
    if(match)match.lines.push(t)
    else cellGroups.push({bounds,lines:[t]})
   }
   const combined=cellGroups.map(g=>{
    if(g.lines.length===1)return {...g.lines[0],_bounds:g.bounds}
    // Punctuation can sit slightly higher than neighbouring words.
    // Rebuild a visual row before inserting any line breaks.
    g.lines.sort((a,b)=>a.y-b.y)
    const rows=[]
    for(const line of g.lines){
     const row=rows.find(prev=>Math.min(prev.y+prev.h,line.y+line.h)-Math.max(prev.y,line.y)>.45*Math.min(prev.h,line.h))
     if(!row){rows.push({...line,parts:[line]});continue}
     row.parts.push(line)
     row.text=row.parts.sort((a,b)=>a.x-b.x).map(p=>p.text).join(' ')
    }
    let x=1e9,y=1e9,r=0,b=0
    for(const l of g.lines){x=Math.min(x,l.x);y=Math.min(y,l.y);r=Math.max(r,l.x+l.w);b=Math.max(b,l.y+l.h)}
    return {...g.lines[0],x,y,w:Math.max(1,r-x),h:Math.max(1,b-y),text:rows.map(l=>l.text).join('\n'),lineCount:rows.length,_bounds:g.bounds}
   })
   words=combined.map(t=>{
    let px=Math.max(0,t.x-1),py=Math.max(0,t.y-1),rx=Math.min(cw,t.x+t.w+1),by=Math.min(ch,t.y+t.h+1)
    if(t._bounds){
     px=Math.max(px,t._bounds.cl+2);rx=Math.min(rx,t._bounds.cr-2)
     py=Math.max(py,t._bounds.ct+2);by=Math.min(by,t._bounds.cb-2)
    }
    // Strictly clamp all 4 edges inside nearby vertical/horizontal table borders so rings never poke into adjacent cells.
    const ys=Math.max(0,Math.floor(t.y+1)),ye=Math.min(ch,Math.ceil(t.y+t.h-1)),vSpan=Math.max(1,ye-ys)
    const xs=Math.max(0,Math.floor(t.x+1)),xe=Math.min(cw,Math.ceil(t.x+t.w-1)),hSpan=Math.max(1,xe-xs)
    for(let x=Math.max(0,Math.floor(t.x-8));x<=Math.min(cw-1,Math.ceil(t.x+6));x++){
     let hits=0;for(let y=ys;y<ye;y++)if(vRule[y*cw+x])hits++
     if(hits>=vSpan*0.6)px=Math.max(px,x+2)
    }
    for(let x=Math.min(cw-1,Math.ceil(t.x+t.w+8));x>=Math.max(0,Math.floor(t.x+t.w-6));x--){
     let hits=0;for(let y=ys;y<ye;y++)if(vRule[y*cw+x])hits++
     if(hits>=vSpan*0.6)rx=Math.min(rx,x-2)
    }
    for(let y=Math.max(0,Math.floor(t.y-8));y<=Math.min(ch-1,Math.ceil(t.y+6));y++){
     let hits=0;for(let x=xs;x<xe;x++)if(hRule[y*cw+x])hits++
     if(hits>=hSpan*0.55)py=Math.max(py,y+2)
    }
    for(let y=Math.min(ch-1,Math.ceil(t.y+t.h+8));y>=Math.max(0,Math.floor(t.y+t.h-6));y--){
     let hits=0;for(let x=xs;x<xe;x++)if(hRule[y*cw+x])hits++
     if(hits>=hSpan*0.55)by=Math.min(by,y-2)
    }
    const cleanText=t.text.split('\n').map(l=>l.replace(/[|_~`^]+/g,' ').replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n')
    return {...t,text:cleanText,x:px,y:py,w:Math.max(1,rx-px),h:Math.max(1,by-py)}
   }).filter(t=>{
    if(!t.text||!/[\p{L}\p{N}☐☑☒]/u.test(t.text))return false
    const d=g.getImageData(t.x,t.y,t.w,t.h).data
    let ink=0,n=d.length/4
    for(let i=0;i<d.length;i+=4)if(d[i]<180&&d[i+1]<180&&d[i+2]<180)ink++
    const ratio=ink/Math.max(1,n)
    return ratio>=0.01&&ratio<=0.85
   })
  }
  g.drawImage(source,0,0,c.width,c.height)
  return words.map(t=>({
   text:t.text,box:{x:t.x/c.width,y:t.y/c.height,w:t.w/c.width,h:t.h/c.height},
   cellId:t._bounds?[t._bounds.cl,t._bounds.ct,t._bounds.cr,t._bounds.cb].join('-'):undefined,
   color:safeInk(g.getImageData(t.x,t.y,t.w,t.h).data)
  }))
 }finally{if(!shared){signal?.removeEventListener('abort',stop);stop()}}
}
// Relink only the edited picture. Other placements can share its media file.
async function patchPictures(z,path,doc,edits,page){
 const targets=new Map()
 for(const r of Object.values(edits||{})){
  if(!r.scan||r.page!==page)continue
  const slot=r.scan.slot
  if(!targets.has(slot))targets.set(slot,[])
  targets.get(slot).push(r)
 }
 if(!targets.size)return
 const links=await rels(z,path),i=path.lastIndexOf('/')+1
 const relFile=path.slice(0,i)+'_rels/'+path.slice(i)+'.rels'
 const rel=await read(z,relFile),types=await read(z,'[Content_Types].xml')
 const refs=all(doc,'a:blip')
 for(const [slot,changes] of targets){
  const node=check(refs[slot],'This picture could not be located for export.')
  const source=check(links[at(node,'r:embed')],'The original picture could not be read.')
  const image=await picture(new Blob([await z.file(source).async('uint8array')]))
  const c=renderPicture(image,changes);image.close()
  const id='scan'+crypto.randomUUID().replaceAll('-',''),name=path.split('/')[0]+'/media/'+id+'.png'
  z.file(name,await bytes(await encode(c)))
  first(types,'Types').elements.push(el('Override',{PartName:'/'+name,ContentType:'image/png'}))
  first(rel,'Relationships').elements.push(el('Relationship',{Id:id,Type:officeNS+'/image',Target:'/'+name}))
  node.attributes['r:embed']=id
 }
 save(z,relFile,rel);save(z,'[Content_Types].xml',types)
}

// Render each page once, before starting the language worker. The visible preview
// and OCR use the same page, including on first use over a slow connection.
async function scanInput(f,{onScanPage,signal},searchablePDF,visit){
 let worker
 async function processPage(source,scale,page,total){
  signal?.throwIfAborted()
  if(page)onScanPage?.(source,page,total)
  if(!worker){
   worker=await startOCR()
   await worker.setParameters({tessedit_pageseg_mode:'3'})
  }
  signal?.throwIfAborted()
  // Only the OCR input is resized. Keep the full source for the PDF page.
  const ratio=source.width?Math.min(1,Math.sqrt(5000000/(source.width*source.height))):1
  let input=source
  if(ratio<1){
   input=canvas(source.width*ratio,source.height*ratio,'white')
   const ctx=input.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(source,0,0,input.width,input.height)
  }
  try{await visit(worker,input,scale,source)}finally{if(input!==source)input.width=0}
 }
 try{
  if(ext(f)!=='pdf'){
   const image=await createImageBitmap(f)
   try{
    onScanPage?.(image)
    if(!searchablePDF){
     // Pass small encoded images directly. Large camera images are
     // downsampled in processPage before being handed to Tesseract.
     return await processPage(image.width*image.height>5000000?image:f)
    }
    const c=canvas(image.width,image.height,'white')
    c.getContext('2d').drawImage(image,0,0)
    await processPage(c,2)
   }finally{image.close()}
   return
  }
  await readPDF(f,async doc=>{
   check(doc.numPages<=15,'Read up to 15 PDF pages at a time.')
   for(let i=1;i<=doc.numPages;i++){
    signal?.throwIfAborted()
    const dpi=searchablePDF?180:175
    const c=await render(doc,i,dpi)
    try{await processPage(c,dpi/72,i,doc.numPages)}finally{c.width=0}
   }
  })
 }finally{await worker?.terminate()}
}
async function recognize(f,options){
 const text=[]
 await scanInput(f,options,false,async(worker,source)=>{
  text.push((await worker.recognize(source)).data.text)
 })
 return text.join('\n\n').trim()
}

// OpenDocument interchange. Only package parts are read, never external relationships.
const officeNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const wNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const pkgNS='http://schemas.openxmlformats.org/package/2006/relationships'
const paragraphStrings=p=>p.elements.filter(x=>['text:p','text:h'].includes(x.name)).map(odText)
function odText(n){
 if(n.type==='text')return n.text
 if(n.name==='text:s')return ' '.repeat(Math.min(300,Math.max(1,+at(n,'text:c')||1)))
 if(n.name==='text:tab')return '\t'
 if(n.name==='text:line-break')return '\n'
 return (n.elements||[]).map(odText).join('')
}
function odRows(t){
 let rows=[],count=0
 for(const tr of all(t,'table:table-row')){
  let r=[]
  for(const cell of tr.elements.filter(e=>e.name==='table:table-cell'||e.name==='table:covered-table-cell')){
   const number=at(cell,'office:value'),x=number!=null&&isFinite(+number)?+number:paragraphStrings(cell).join(' '),repeat=+at(cell,'table:number-columns-repeated')||1
   if(repeat>1000&&x==='')continue
   check(r.length+repeat<=1000,'Too many repeated columns.')
   for(let i=0;i<repeat;i++)r.push(x)
  }
  while(r.length&&r.at(-1)==='')r.pop()
  if(!r.length)continue
  let times=+at(tr,'table:number-rows-repeated')||1
  check((count+=r.length*times)<200000&&times<50000,'Too many spreadsheet cells.')
  for(let i=0;i<times;i++)rows.push(r)
 }
 return rows
}
function odPackage(kind,body){
 const z=new JSZip(),mime='application/vnd.oasis.opendocument.'+kind,prefix='urn:oasis:names:tc:opendocument:xmlns:'
 const ns=['office','text','table','draw','presentation','style','fo','svg'].map(x=>' xmlns:'+x+'="'+prefix+({draw:'drawing',fo:'xsl-fo-compatible',svg:'svg-compatible'}[x]||x)+':1.0"').join('')
 z.file('mimetype',mime,{compression:'STORE'})
 const pres=kind==='presentation'
 const pageLayout=pres?'<style:page-layout style:name="wide"><style:page-layout-properties fo:page-width="28cm" fo:page-height="15.75cm" style:print-orientation="landscape" fo:margin-top="1cm" fo:margin-bottom="1cm" fo:margin-left="1cm" fo:margin-right="1cm"/></style:page-layout>':''
 const autoStyles=pres?'<style:style style:name="dp1" style:family="drawing-page"><style:drawing-page-properties presentation:background-visible="true" presentation:background-objects-visible="true" draw:fill="solid" draw:fill-color="#ffffff"/></style:style><style:style style:name="gr1" style:family="graphic"><style:graphic-properties draw:stroke="none" draw:fill="none" draw:textarea-horizontal-align="left" draw:textarea-vertical-align="top"/></style:style>':''
 const layers=pres?'<draw:layer-set><draw:layer draw:name="layout"/><draw:layer draw:name="background"/><draw:layer draw:name="backgroundobjects"/><draw:layer draw:name="controls"/><draw:layer draw:name="measurelines"/></draw:layer-set>':''
 z.file('styles.xml',head+`<office:document-styles${ns} office:version="1.3"><office:styles><style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-size="28pt" fo:font-weight="bold" fo:color="#1e293b"/></style:style><style:style style:name="Body" style:family="paragraph"><style:text-properties fo:font-size="16pt" fo:color="#334155"/></style:style></office:styles><office:automatic-styles>${pageLayout}${autoStyles}</office:automatic-styles>${pres?'<office:master-styles><style:master-page style:name="Main" style:page-layout-name="wide" draw:style-name="dp1">${layers}</style:master-page></office:master-styles>':''}</office:document-styles>`)
 z.file('content.xml',head+`<office:document-content${ns} office:version="1.3"><office:automatic-styles>${autoStyles}</office:automatic-styles><office:body><office:${kind}>${body}</office:${kind}></office:body></office:document-content>`)
 z.file('META-INF/manifest.xml',head+`<manifest:manifest xmlns:manifest="${prefix}manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>`)
 return pack(z)
}
function odGrid(rows,name){
 const n=rows.reduce((s,r)=>Math.max(s,r.length),0)
 check(n,'No table values found.')
 return `<table:table table:name="${name}"><table:table-column table:number-columns-repeated="${n}"/>`+rows.map(r=>'<table:table-row>'+Array.from({length:n},(_,i)=>`<table:table-cell office:value-type="${typeof r[i]==='number'?'float" office:value="'+r[i]:'string'}"><text:p>${escape(r[i])}</text:p></table:table-cell>`).join('')+'</table:table-row>').join('')+'</table:table>'
}
async function convertOffice(k,f){
 if(k==='xlsx2ods')return odPackage('spreadsheet',odGrid(await table(f,k,{}),'Sheet1'))
 const suffix=ext(f)
 const legacy=(k==='docx2odt'&&suffix==='doc'||k==='pptx2odp'&&suffix==='ppt')?await import('./legacy-office.js?v=61636ea1decd'):null
 if(legacy&&suffix==='doc')return odPackage('text',legacy.legacyDoc(await bytes(f)).map(s=>'<text:p>'+escape(s)+'</text:p>').join(''))
 const z=legacy?null:await archive(f)
 if(k==='pptx2odp'){
  const slides=legacy?legacy.legacyPpt(await bytes(f)):[],out=[]
  if(!legacy){
   const path='ppt/presentation.xml',deck=await read(z,path),links=await rels(z,path)
   for(const s of all(deck,'p:sldId')){
    const slide=await read(z,links[at(s,'r:id')])
    slides.push(all(first(slide,'p:spTree'),'a:p').map(p=>textOf(p,'a:t')).filter(Boolean))
   }
  }
  for(const lines of slides){
   const [title,...body]=lines.length?lines:['Slide '+(out.length+1)]
   const box=(y,h,style,txt)=>`<draw:frame draw:style-name="gr1" draw:layer="layout" svg:x="1.8cm" svg:y="${y}cm" svg:width="24.4cm" svg:height="${h}cm"><draw:text-box>${txt.map(x=>'<text:p text:style-name="'+style+'">'+escape(x)+'</text:p>').join('')}</draw:text-box></draw:frame>`
   const frames=[box(1.5,2.4,'Title',[title||''])]
   if(body.length)frames.push(box(4.4,10,'Body',body))
   out.push(`<draw:page draw:name="Slide ${out.length+1}" draw:style-name="dp1" draw:master-page-name="Main">${frames.join('')}</draw:page>`)
  }
  check(out.length,'No slides found in this presentation.')
  return odPackage('presentation',out.join(''))
 }
 const blocks=[]
 if(k.startsWith('docx')){
  const root=first(await read(z,'word/document.xml'),'w:body')
  let i=0
  for(const node of root.elements){
   if(node.name==='w:p')blocks.push({text:textOf(node,'w:t'),heading:/^(title|heading)/i.test(styleName(node))})
   if(node.name==='w:tbl')blocks.push({rows:tableRows(node)})
  }
  if(k==='docx2odt')return odPackage('text',blocks.map(b=>b.rows?odGrid(b.rows,'Table'+(++i)):b.heading?'<text:h text:outline-level="1">'+escape(b.text)+'</text:h>':'<text:p>'+escape(b.text)+'</text:p>').join(''))
  const rtf=s=>s.replace(/[\\{}]/g,'\\$&').replace(/[^\x00-\x7f]/g,c=>'\\u'+(c.charCodeAt(0)<<16>>16)+'?').replace(/\t/g,'\\tab ')
  return '{\\rtf1\\ansi\\uc1\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs22 '+blocks.map(b=>(b.heading?'\\b\\fs32 ':'')+rtf(b.rows?b.rows.map(r=>r.join('\t')).join('\n'):b.text).replaceAll('\n','\\par ')+(b.heading?'\\b0\\fs22 ':'')+'\\par\n').join('')+'}'
 }
 const body=first(await read(z,'content.xml'),'office:body')
 if(k.startsWith('ods')){
  const rows=odRows(first(body,'table:table'))
  return k==='ods2xlsx'?xlsx(rows):print(rows.map((cells,i)=>({cells,heading:i===0})))
 }
 if(k.startsWith('odp')){
  const pages=all(body,'draw:page').map(p=>p.elements.filter(e=>e.name!=='presentation:notes').flatMap(e=>[...all(e,'text:h'),...all(e,'text:p')].map(odText)).filter(s=>s.trim()))
  check(pages.some(a=>a.length),'No slide text found.')
  if(k==='odp2pptx')return slides('16:9',pages.map(p=>p.join('\n')))
  return print(pages.flatMap((a,i)=>(a.length?a:[' ']).map((text,j)=>({text,pageBreak:i>0&&j===0,heading:!j,size:j?19:32}))),{w:960,h:540})
 }
 for(const node of first(body,'office:text').elements){
  if(node.name==='text:h'||node.name==='text:p')blocks.push({text:odText(node),heading:node.name==='text:h'})
  if(node.name==='table:table')odRows(node).forEach((cells,i)=>blocks.push({cells,heading:!i}))
  if(['text:list','text:section'].includes(node.name))all(node,'text:p').forEach(p=>blocks.push({text:odText(p)}))
 }
 check(blocks.length,'No readable paragraphs.')
 if(k==='odt2pdf')return print(blocks)
 return word(blocks.map(b=>b.cells?b.cells.join('     '):b.heading&&b.text?{title:b.text}:b.text))
}
async function headers(f,o){
 const z=await archive(f),path='word/document.xml',rp='word/_rels/document.xml.rels',cp='[Content_Types].xml'
 const doc=await read(z,path),links=await read(z,rp),ct=await read(z,cp)
 const body=first(doc,'w:body'),parts=all(doc,'w:sectPr')
 if(!parts.length)parts.push(ensure(body,'w:sectPr'))
 for(const type of ['footer','header']){
  const name=type==='header'?'hdr':'ftr',s='w:'+type+'Reference',id='rPaperdesk'+name,file='paperdesk-'+type+'.xml'
  const root=first(links,'Relationships')
  root.elements=root.elements.filter(e=>at(e,'Id')!==id)
  root.elements.push(el('Relationship',{Id:id,Type:officeNS+'/'+type,Target:file}))
  const types=first(ct,'Types');types.elements=types.elements.filter(e=>at(e,'PartName')!=='/word/'+file)
  types.elements.push(el('Override',{PartName:'/word/'+file,ContentType:'application/vnd.openxmlformats-officedocument.wordprocessingml.'+type+'+xml'}))
  z.file('word/'+file,head+`<w:${name} xmlns:w="${wNS}"><w:p><w:r><w:t>${escape(o[type])}</w:t></w:r></w:p></w:${name}>`)
  for(const part of parts){
   part.elements=part.elements.filter(e=>!(e.name===s&&at(e,'w:type')==='default'))
   part.elements.unshift(el(s,{'w:type':'default','r:id':id,'xmlns:r':officeNS}))
  }
 }
 save(z,path,doc);save(z,rp,links);save(z,cp,ct);return pack(z)
}
async function alterSlides(f,o,k){
 const z=await archive(f),path='ppt/presentation.xml',rp='ppt/_rels/presentation.xml.rels',cp='[Content_Types].xml',deck=await read(z,path)
 const list=first(deck,'p:sldIdLst'),ids=all(list,'p:sldId')
 check(ids.length&&ids.length<=100,'Choose a presentation with 1 to 100 slides.')
 if(k==='pptsplit'){
  const result=new JSZip()
  for(const [i,slide] of ids.entries()){
   list.elements=[slide];save(z,path,deck);result.file('Slide-'+(i+1)+'.pptx',await pack(z))
  }
  return pack(result)
 }
 const links=await read(z,rp),ct=await read(z,cp),last=(await rels(z,path))[at(ids.at(-1),'r:id')],size=first(deck,'p:sldSz')
 const layout=Object.values(await rels(z,last)).find(v=>v.startsWith('ppt/slideLayouts/'))||'ppt/slideLayouts/slideLayout1.xml'
 const W=+at(size,'cx')/914400,H=+at(size,'cy')/914400
 const gen=await archive(await slides([W,H],[o.title+'\n'+o.body]))
 let i=ids.length+1;while(z.file('ppt/slides/slide'+i+'.xml'))i++
 let id='rPaperdesk'+i
 const filename='slides/slide'+i+'.xml'
 z.file('ppt/'+filename,await gen.file('ppt/slides/slide1.xml').async('string'))
 z.file('ppt/slides/_rels/slide'+i+'.xml.rels',head+`<Relationships xmlns="${pkgNS}"><Relationship Id="rId1" Type="${officeNS}/slideLayout" Target="/${escape(layout)}"/></Relationships>`)
 list.elements.push(el('p:sldId',{id:1+Math.max(...ids.map(x=>+at(x,'id'))),'r:id':id}))
 first(links,'Relationships').elements.push(el('Relationship',{Id:id,Type:officeNS+'/slide',Target:filename}))
 first(ct,'Types').elements.push(el('Override',{PartName:'/ppt/'+filename,ContentType:'application/vnd.openxmlformats-officedocument.presentationml.slide+xml'}))
 save(z,path,deck);save(z,rp,links);save(z,cp,ct);return pack(z)
}
async function pngDpi(f,dpi){
 const im=await picture(f),c=canvas(im.width,im.height)
 c.getContext('2d').drawImage(im,0,0);im.close()
 const src=await bytes(await encode(c)),v=new DataView(src.buffer),chunk=new Uint8Array(21),b=new DataView(chunk.buffer)
 b.setUint32(0,9);chunk.set([112,72,89,115],4);b.setUint32(8,Math.round(dpi/.0254));b.setUint32(12,Math.round(dpi/.0254));chunk[16]=1
 let crc=-1
 for(let x of chunk.slice(4,17)){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 b.setUint32(17,~crc)
 let pieces=[src.slice(0,33),chunk]
 for(let i=33;i<src.length;){let end=i+v.getUint32(i)+12;if(v.getUint32(i+4)!==0x70485973)pieces.push(src.slice(i,end));i=end}
 return new Blob(pieces)
}
async function wordLayout(doc,z){
 const images=await rels(z,'word/document.xml')
 const ps=all(doc,'w:p'),rows=[],refs=all(doc,'a:blip')
 for(const x of first(doc,'w:body').elements){
  if(x.name==='w:p')rows.push({pageBreak:!!first(x,'w:pageBreakBefore')||all(x,'w:br').some(br=>at(br,'w:type')==='page'),i:ps.indexOf(x),style:styleName(x),align:at(first(x,'w:jc'),'w:val')})
  if(x.name==='w:p')for(const pic of all(x,'w:drawing')){
   const image=await officeImage(z,images,pic)
   if(image)rows.push({image,slot:refs.indexOf(first(pic,'a:blip')),overlay:['Paperdesk marks','PDFWITHLOVE marks'].includes(at(first(pic,'wp:docPr'),'name')),width:+at(first(pic,'wp:extent'),'cx')/12700||220})
  }
  if(x.name==='w:tbl')rows.push({table:all(x,'w:tr').map(tr=>all(tr,'w:tc').map(tc=>all(tc,'w:p').map(p=>ps.indexOf(p))))})
 }
 // Include images in tables, content controls and nested drawings.
 for(const [slot,ref] of refs.entries()){
  if(rows.some(p=>p.slot===slot))continue
  const image=await officeImage(z,images,ref)
  if(image)rows.push({image,slot,width:480})
 }
 return rows
}
async function slideLayout(doc,W,H,z,links){
 const pictures=[],refs=all(doc,'a:blip')
 const background=first(doc,'p:bg')
 if(background){
  const image=await officeImage(z,links,background)
  if(image)pictures.push({image,slot:refs.indexOf(first(background,'a:blip')),x:0,y:0,w:W,h:H})
 }
 for(const x of all(doc,'p:pic')){
  const image=await officeImage(z,links,x),pos=first(x,'a:off'),box=first(x,'a:ext')
  if(image)pictures.push({image,slot:refs.indexOf(first(x,'a:blip')),overlay:['Paperdesk overlay','PDFWITHLOVE overlay'].includes(at(first(x,'p:cNvPr'),'name')),x:+at(pos,'x')/12700||0,y:+at(pos,'y')/12700||0,w:+at(box,'cx')/12700||W,h:+at(box,'cy')/12700||H})
 }
 const ps=all(doc,'a:p')
 const tables=[]
 for(const frame of all(doc,'p:graphicFrame')){
  const table=first(frame,'a:tbl')
  if(!table)continue
  const pos=first(frame,'a:off'),box=first(frame,'a:ext')
  tables.push({
   x:+at(pos,'x')/12700||0,y:+at(pos,'y')/12700||0,w:+at(box,'cx')/12700||W,h:+at(box,'cy')/12700||0,
   widths:all(table,'a:gridCol').map(c=>+at(c,'w')/12700),
   rows:all(table,'a:tr').map(row=>({height:+at(row,'h')/12700,cells:all(row,'a:tc').map(cell=>({
    fill:colorOf(at(first(child(child(cell,'a:tcPr'),'a:solidFill'),'a:srgbClr'),'val')),
    ps:all(cell,'a:p').map(p=>ps.indexOf(p))
   }))}))
  })
 }
 return {tables,pictures,w:W,h:H,bg:colorOf(at(first(first(doc,'p:bg'),'a:srgbClr'),'val')),shapes:all(doc,'p:sp').map((shape,j)=>{
  const pos=first(shape,'a:off'),box=first(shape,'a:ext'),pr=first(shape,'a:defRPr')
  const props=child(shape,'p:spPr'),geometry=at(child(props,'a:prstGeom'),'prst')
  const fill=colorOf(at(first(child(props,'a:solidFill'),'a:srgbClr'),'val'))
  return {geometry,fill,x:pos?+at(pos,'x')/12700:40,y:pos?+at(pos,'y')/12700:40+80*j,w:+at(box,'cx')/12700||W-80,h:+at(box,'cy')/12700||60,size:+at(pr,'sz')/100||(j?18:30),bold:at(pr,'b')==='1',color:colorOf(at(first(pr,'a:srgbClr'),'val')),ps:all(shape,'a:p').map(p=>ps.indexOf(p))}
 })}
}

async function extension(k,f,o,action){
 if(k==='lock')return (await import('./protect.js')).protect(f,o.password)
 if(k==='dochead')return headers(f,o)
 if(k==='pptadd'||k==='pptsplit')return alterSlides(f,o,k)
 if(k==='imgdpi')return pngDpi(f,o.dpi)
 if(k.includes('2'))return convertOffice(k,f)
 if(k==='searchpdf')return searchable(f,o)
 if(k==='pdfedit')return action==='inspect'?readPDF(f,d=>pageModel(d,o.page||0,!o.viewer)):editedPDF(f,o.edits||{})
 if(k==='pdfimgs')return extractPictures(f)
 if(k==='pdfxls')return pdfTables(f)
 if(k==='unlock'){
  check(o.password,'Enter the current password.')
  return readPDF(f,async doc=>{
   const pdf=await PDF.create()
   for(let i=1;i<=doc.numPages;i++){
    const c=await render(doc,i,144)
    await insertPage(pdf,c,c.width/2,c.height/2,.94);c.width=0
   }
   return pdf.save()
  },o.password)
 }
 const doc=await PDF.load(await bytes(f),{updateMetadata:false}),ctx=doc.context,pages=doc.getPages(),cat=doc.catalog
 check(pages.length<=100,'Use up to 100 pages.')
 if(k==='tabs'){
  const outline=ctx.obj({Type:'Outlines'}),root=ctx.register(outline)
  const titles=lines(o.list).map(line=>{
   const m=line.match(/^(\d+)\s*\|\s*(.+)$/)
   check(m&&pages[+m[1]-1]&&m[2].trim(),'Enter a valid page number and title, separated by |.')
   const b=ctx.obj({Title:PDFHexString.fromText(m[2].trim()),Parent:root,Dest:[pages[+m[1]-1].ref,'Fit']})
   return [b,ctx.register(b)]
  })
  check(titles.length>0&&titles.length<1000,'Enter 1–999 bookmarks.')
  titles.forEach(([b],i)=>{if(i)b.set(key('Prev'),titles[i-1][1]);if(i<titles.length-1)b.set(key('Next'),titles[i+1][1])})
  outline.set(key('First'),titles[0][1]);outline.set(key('Last'),titles.at(-1)[1]);outline.set(key('Count'),ctx.obj(titles.length))
  cat.set(key('Outlines'),root);cat.set(key('PageMode'),key('UseOutlines'))
 }else if(k==='detach'||k==='audit'){
  const names=cat.lookup(key('Names')),inventory={pages:pages.length,links:0,fields:0,annotations:0,embeddedFiles:0,scriptMarkers:0,warning:'Counts are informational and do not establish safety.'}
  for(const [,obj] of ctx.enumerateIndirectObjects()){
   const d=obj.dict||obj
   if(!(d instanceof PDFDict))continue
   if(String(d.get(key('Type')))==='/EmbeddedFile')inventory.embeddedFiles++
   if(d.has(key('JS'))||String(d.get(key('S')))==='/JavaScript')inventory.scriptMarkers++
  }
  if(k==='detach'){names?.delete(key('EmbeddedFiles'));cat.delete(key('AF'))}
  for(const p of pages){
   const a=p.node.Annots()
   if(k==='detach')p.node.delete(key('AF'))
   for(let j=(a?.size()||0)-1;j>=0;j--){
    const type=String(a.lookup(j,PDFDict).get(key('Subtype')))
    inventory.annotations++
    if(type==='/Link')inventory.links++
    if(type==='/Widget')inventory.fields++
    if(k==='detach'&&type==='/FileAttachment')a.remove(j)
   }
  }
  if(k==='audit')return json(inventory)
  // Remove now-unreachable file streams during serialization.
  const live=new Set()
  function visit(item){
   if(!item||live.has(item))return
   live.add(item)
   if(item instanceof PDFLib.PDFRef)visit(ctx.lookup(item))
   else if(item instanceof PDFDict)item.entries().forEach(([,v])=>visit(v))
   else if(item instanceof PDFLib.PDFArray)item.asArray().forEach(visit)
   else if(item.dict)visit(item.dict)
  }
  Object.values(ctx.trailerInfo).forEach(visit)
  for(const [ref] of ctx.enumerateIndirectObjects())if(!live.has(ref))ctx.delete(ref)
 }else if(k==='fonts'){
  const rows=[['Page','Resource','Font','Type','Encoding','Embedded']]
  pages.forEach((p,i)=>{
   const seen=new Set()
   function inspect(r){
    if(!r||seen.has(r))return
    seen.add(r)
    for(const [name,ref] of r.lookup(key('Font'))?.entries()||[]){
     const font=ctx.lookup(ref),sub=font.lookup(key('DescendantFonts'))?.lookup(0)||font,desc=sub.lookup(key('FontDescriptor'))
     const field=x=>String(font.get(key(x))||'').slice(0,160).replace(/^\//,'')
     rows.push([i+1,String(name),field('BaseFont'),field('Subtype'),field('Encoding'),['FontFile','FontFile2','FontFile3'].some(x=>desc?.has(key(x)))?'yes':'no'])
    }
    for(const [,ref] of r.lookup(key('XObject'))?.entries()||[])inspect(ctx.lookup(ref).dict?.lookup(key('Resources')))
   }
   inspect(p.node.Resources())
  })
  return csv(rows)
 }else if(['redact','highlight','underline','strike'].includes(k)){
  const out=await PDF.create(),wanted=new Set(pageList(o.pages,pages.length)),str=o.phrase.toLowerCase()
  check(str.length,'Enter text to find.')
  let count=0
  await readPDF(f,async d=>{
   for(const i of wanted){
    const p=await d.getPage(i+1),model=await pageModel(d,i),view=p.getViewport({scale:1})
    let c,g
    if(k==='redact'){c=await render(d,i+1,144);g=c.getContext('2d');g.scale(2,2);g.fillStyle='#000'}
    for(const r of model.items){
     const s=r.text.toLowerCase()
     for(let j=s.indexOf(str);j!==-1;j=s.indexOf(str,j+str.length)){
      const measure=canvas(1,1).getContext('2d');measure.font=fontCSS(r)
      const scale=r.w/Math.max(.01,measure.measureText(r.text).width)
      let x=r.x+measure.measureText(r.text.slice(0,j)).width*scale-1,y=r.y,w=measure.measureText(r.text.slice(j,j+str.length)).width*scale+2,h=r.h
      if(k==='redact'){
       // Cover the complete text run so character-width estimates cannot leave part of a match.
       g.fillRect(r.x-3,r.y-3,r.w+6,r.h+6)
      }else{
       const points=[...view.convertToPdfPoint(x,y),...view.convertToPdfPoint(x+w,y),...view.convertToPdfPoint(x,y+h),...view.convertToPdfPoint(x+w,y+h)]
       const xs=points.filter((_,j)=>j%2===0),ys=points.filter((_,j)=>j%2===1)
       const annotation=ctx.obj({Type:'Annot',Subtype:{highlight:'Highlight',underline:'Underline',strike:'StrikeOut'}[k],Rect:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],QuadPoints:points,C:o.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255),CA:k==='highlight'?.42:1,F:4})
       pages[i].node.addAnnot(ctx.register(annotation))
      }
      count++
     }
    }
    if(c){await insertPage(out,c,view.width,view.height,.94);c.width=0}
   }
  })
  check(count,'No matching horizontal text found. Check the phrase and pages.')
  if(k==='redact')return out.save()
 }else throw Error('This action is unavailable.')
 return doc.save()
}
async function extractPictures(f){
 const {OPS,ImageKind}=await import('./assets/pdf.min.mjs')
 return readPDF(f,async d=>{
  const z=new JSZip(),seen=new Set();let n=0
  for(let i=1;i<=d.numPages;i++){
   const p=await d.getPage(i),list=await p.getOperatorList()
   for(const [j,fn] of list.fnArray.entries()){
    if(![OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageXObjectRepeat].includes(fn))continue
    const ref=list.argsArray[j][0]
    const im=typeof ref==='string'?await new Promise(resolve=>(ref.startsWith('g_')?p.commonObjs:p.objs).get(ref,resolve)):ref
    if(!im||seen.has(im))continue
    seen.add(im)
    const c=canvas(im.width,im.height),g=c.getContext('2d'),data=im.data
    if(im.bitmap)g.drawImage(im.bitmap,0,0)
    else if(data){
     const image=g.createImageData(im.width,im.height),a=image.data
     if(im.kind===ImageKind.RGBA_32BPP)a.set(data)
     else for(let l=0;l<im.width*im.height;l++){
      if(im.kind===ImageKind.RGB_24BPP){a[l*4]=data[l*3];a[l*4+1]=data[l*3+1];a[l*4+2]=data[l*3+2]}
      else {let x=l%im.width,y=Math.floor(l/im.width);a[l*4]=a[l*4+1]=a[l*4+2]=data[y*Math.ceil(im.width/8)+(x>>3)]&(128>>(x%8))?255:0}
      a[l*4+3]=255
     }
     g.putImageData(image,0,0)
    }else continue
    const b=await encode(c);
    z.file('Page-'+i+'-image-'+(++n)+'.png',await b.arrayBuffer());c.width=0
   }
  }
  check(n,'No embedded raster images found. Use PDF to PNG for whole pages.');return pack(z)
 })
}
async function pdfTables(f){
 const tables=[]
 await readPDF(f,async doc=>{
  for(let i=0;i<doc.numPages;i++){
   const {items}=await pageModel(doc,i),rows=[]
   for(const item of items.sort((a,b)=>a.baseline-b.baseline||a.x-b.x)){
    if(!rows.length||Math.abs(rows.at(-1)[0].baseline-item.baseline)>3)rows.push([])
    rows.at(-1).push(item)
   }
   let seq=[]
   function flush(){if(seq.length>1)tables.push(seq.map(r=>r.map(x=>/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(x.text)?Number(x.text):x.text)));seq=[]}
   for(const row of rows){
    row.sort((a,b)=>a.x-b.x)
    if(row.length<2){flush();continue}
    if(seq.length&&(row.length!==seq[0].length||row.some((x,i)=>Math.abs(x.x-seq[0][i].x)>38)||row[0].baseline-seq.at(-1)[0].baseline>85))flush()
    seq.push(row)
   }
   flush()
  }
 })
 check(tables.length,'No aligned table detected. Try a PDF with selectable rows and columns.')
 const book=await JSZip.loadAsync(await xlsx(tables[0]))
 const wb=await read(book,'xl/workbook.xml'),rel=await read(book,'xl/_rels/workbook.xml.rels'),ct=await read(book,'[Content_Types].xml')
 for(let i=2;i<=tables.length;i++){
  const name='worksheets/sheet'+i+'.xml',id='rId'+i
  const sub=await JSZip.loadAsync(await xlsx(tables[i-1]))
  book.file('xl/'+name,await sub.file('xl/worksheets/sheet1.xml').async('string'))
  first(wb,'sheets').elements.push(el('sheet',{name:'Table '+i,sheetId:i,'r:id':id}))
  first(rel,'Relationships').elements.push(el('Relationship',{Id:id,Type:officeNS+'/worksheet',Target:name}))
  first(ct,'Types').elements.push(el('Override',{PartName:'/xl/'+name,ContentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'}))
 }
 save(book,'xl/workbook.xml',wb);save(book,'xl/_rels/workbook.xml.rels',rel);save(book,'[Content_Types].xml',ct)
 return pack(book)
}
function searchLayer(p,font,items,H){
 for(const r of items){
  const text=r.text?.replace(/[\t\r\n]/g,' ')
  if(!text?.trim())continue
  let width
  try{width=font.widthOfTextAtSize(text,1)}catch{continue}
  if(width>0&&r.w>0)p.drawText(text,{font,x:r.x,y:H-r.baseline,size:r.w/width,opacity:0,rotate:degrees(-(r.angle||0))})
 }
}
async function searchable(f,options){
 const pdf=await PDF.create(),font=await pdf.embedFont(StandardFonts.Helvetica)
 let count=0
 await scanInput(f,options,true,async(worker,input,scale,c)=>{
  const sx=c.width/input.width/scale,sy=c.height/input.height/scale
  let p=await insertPage(pdf,c,c.width/scale,c.height/scale,.94)
  const {data}=await worker.recognize(input,{}, {text:true,blocks:true})
  const rows=[]
  for(const block of data.blocks||[])for(const para of block.paragraphs)for(const line of para.lines){
   const {x0,x1,y1}=line.bbox
   rows.push({text:line.text.trim(),x:x0*sx,w:(x1-x0)*sx,baseline:y1*sy})
  }
  searchLayer(p,font,rows,c.height/scale);count+=rows.length
 })
 check(count,'No readable English text found.');return pdf.save()
}

export const fontCSS=r=>(r.italic?'italic ':'')+(r.bold?'bold ':'')+r.size+'px '+(r.font||'Arial')+',sans-serif'
// Some PDF writers emit separate runs for the protocol, punctuation and
// query string. Merge only tight, aligned URL fragments. Keep the original
// drawing operators together so an edit also clears the entire old link.
export function joinURLRuns(items){
 const result=[]
 for(const item of items){
  const prev=result.at(-1)
  if(prev&&!prev.unsupported&&!item.unsupported&&
    /(?:https?:?|www\.)\S*$/i.test(prev.text)&&!/\s/.test(item.text.trim())&&
    Math.abs(item.baseline-prev.baseline)<.2*prev.size&&
    Math.abs(item.size-prev.size)<.25*prev.size){
   const gap=item.x-(prev.x+prev.w)
   if(gap>=-.15*prev.size&&gap<=.24*prev.size){
    prev.text=prev.text.trimEnd()+item.text.trimStart()
    prev.w=item.x+item.w-prev.x
    prev.ops=[...new Set([...prev.ops,...item.ops])]
    continue
   }
  }
  result.push(item)
 }
 items.length=result.length
 result.forEach((item,i)=>items[i]=item)
 return items
}
export async function pageModel(doc,index,editing=false){
 const {OPS,Util}=await import('./assets/pdf.min.mjs'),page=await doc.getPage(index+1)
 const list=await page.getOperatorList(),content=await page.getTextContent(),ops=[],stack=[]
 // Keep the page rotation outside the text/scan coordinate system. Some
 // producers store sideways glyphs and use /Rotate to make them upright.
 const runs=content.items.filter(t=>t.str?.trim()&&t.width)
 const horizontal=runs.filter(t=>t.transform[0]>0&&Math.abs(t.transform[1])<.1)
 const displayRotation=editing&&horizontal.length*2>=runs.length?page.rotate:0
 const view=page.getViewport({scale:1,rotation:page.rotate-displayRotation})
 let state={color:'#202438',invisible:false}
 for(const [n,fn] of list.fnArray.entries()){
  let a=list.argsArray[n]
  if(fn===OPS.save)stack.push({...state})
  if(fn===OPS.restore)state=stack.pop()||state
  if(fn===OPS.setTextRenderingMode)state.invisible=a[0]===3
  if(fn===OPS.setFillRGBColor)state.color=colorOf(String(a[0]).replace('#',''))||'#202438'
  if(fn===OPS.setGState)for(const pair of a[0]||[])if(pair[0]==='ca')state.invisible=pair[1]===0
  if(fn===OPS.showText||fn===OPS.showSpacedText){
   const text=a[0].map(v=>v.unicode||'').join('').replace(/\s+/g,' ').trim()
   if(text)ops.push({text,n,...state})
  }
 }
 // A photo scan can have a small native header or a page number.
 const hasScanImage=(!horizontal.length&&list.fnArray.some(fn=>fn===OPS.constructPath||fn===OPS.paintImageMaskXObject))||list.fnArray.some((fn,i)=>{
  const args=list.argsArray[i]
  if(fn===OPS.paintImageXObject)return args[1]>=160&&args[2]>=48
  if(fn===OPS.paintInlineImageXObject)return args[0]?.width>=160&&args[0]?.height>=48
  return false
 })
 const items=[]
 for(const t of content.items){
  if(!t.str?.trim()||!t.width)continue
  const tr=Util.transform(view.transform,t.transform)
  if(Math.abs(tr[1])>.1||tr[0]<=0||Math.abs(tr[2])>1){items.push({unsupported:true,text:t.str});continue}
  let font
  if(page.commonObjs.has(t.fontName))font=page.commonObjs.get(t.fontName)
  const name=font?.name||content.styles[t.fontName]?.fontFamily||''
  const size=Math.max(1,Math.hypot(tr[2],tr[3])),x=tr[4],baseline=tr[5]
  const family=name.replace(/^[A-Z]{6}\+/,'').replace(/[-,]?(bold|italic|regular|oblique|mt|ps)+$/i,'').replace(/[^\p{L}\p{N} ]/gu,'')
  const installed=['Arial','Calibri','Verdana','Georgia','Cambria','Times New Roman','Courier New','Tahoma','Trebuchet MS','Segoe UI','Garamond','Noto Sans'].find(f=>f.replaceAll(' ','').toLowerCase()===family.replaceAll(' ','').toLowerCase())
  const fallback=installed||(/courier|mono/i.test(name)?'Courier New':/times|^serif/i.test(name)?'Times New Roman':'Arial')
  items.push({key:index+'.'+items.length,page:index,text:t.str,x,y:baseline-size*.94,w:t.width,h:size*1.2,baseline,size:+size.toFixed(2),font:fallback,bold:!!font?.bold||/bold/i.test(name),italic:!!font?.italic||/italic|oblique/i.test(name),color:'#202438',ops:[]})
 }
 linkTextOps(items,ops)
 joinURLRuns(items)
 if(editing){
  const ctx=document.createElement('canvas').getContext('2d')
  for(const item of items)if(!item.unsupported){
   ctx.font=fontCSS(item)
   const ratio=item.w/Math.max(.01,ctx.measureText(item.text).width)
   if(ratio>.35&&ratio<3)item.stretch=ratio
  }
  const links=await page.getAnnotations().catch(()=>[])
  for(const link of links){
   const url=safeURL(link.url||'')
   if(!url||!link.rect)continue
   const [x,y,u,v]=view.convertToViewportRectangle(link.rect)
   for(const item of items){
    const cx=item.x+item.w/2,cy=item.y+item.h/2
    if(cx>=Math.min(x,u)&&cx<=Math.max(x,u)&&cy>=Math.min(y,v)&&cy<=Math.max(y,v))item.href=url
   }
  }
 }
 return {displayRotation,renderRotation:view.rotation,graphics:editing?pdfPictures(list,OPS,Util,view):[],hasScanImage,items:items.filter(r=>!r.unsupported),w:view.width,h:view.height,count:doc.numPages,index}
}
export async function pdfSurface(doc,model,changes={},scale=1.6,compatibility=false){
 const p=await doc.getPage(model.index+1),view=p.getViewport({scale,rotation:model.renderRotation??p.rotate}),c=canvas(view.width,view.height,'white',compatibility?{willReadFrequently:true}:undefined),g=c.getContext('2d')
 const edited=model.items.filter(r=>changes[r.key])
 const skip=new Set(edited.flatMap(r=>r.ops))
 await p.render({canvasContext:g,viewport:view,background:'white',operationsFilter:skip.size?i=>!skip.has(i):undefined}).promise
 for(const r of edited)if(!r.ops.length){
  cleanBox(c,r.scan?.box||{x:r.x/model.w,y:r.y/model.h,w:r.w/model.w,h:r.h/model.h})
 }
 return c
}
export function drawMarks(g,marks){
 for(const r of marks){
  g.save()
  if(r.angle){
   const {x,y,w,h}=bounds(r),cx=x+w/2,cy=y+h/2
   g.translate(cx,cy);g.rotate(r.angle*Math.PI/180);g.translate(-cx,-cy)
  }
  if(r.kind==='pen'){
   g.lineCap='round';g.lineJoin='round';g.strokeStyle=r.color;g.lineWidth=r.thick||2
   g.beginPath();r.points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
  }else if(r.kind==='highlight'){
   g.globalAlpha=.35;g.fillStyle=r.color;g.fillRect(r.x,r.y,r.w,r.h)
  }else if(r.kind==='rect'){
   g.strokeStyle=r.color;g.lineWidth=2;g.strokeRect(r.x,r.y,r.w,r.h)
  }else if(r.img){
   if(r.w&&r.h){
    const scale=Math.min(r.w/r.img.width,r.h/r.img.height)
    g.drawImage(r.img,r.x,r.y,r.img.width*scale,r.img.height*scale)
   }
  }else if(r.kind==='blank'||r.kind==='patch'){
   g.fillStyle=r.kind==='patch'?r.color:'#000000';g.fillRect(r.x,r.y,r.w,r.h)
  }else if(['sticky','date','watermark'].includes(r.kind)){
   const {x,y,w,h,label}=r
   if(r.kind==='sticky'){g.fillStyle=r.color||'#ffed97';g.fillRect(x,y,w,h)}
   if(r.kind==='watermark')g.globalAlpha=.35
   g.fillStyle=r.kind==='sticky'?noteInk(r.color||'#ffed97'):r.color
   g.textBaseline='middle';g.textAlign='center'
   const lines=r.kind==='sticky'?label.match(/[\s\S]{1,20}/gu):[label]
   g.font='600 '+Math.max(1,Math.min(r.kind==='watermark'?72:18,h/(lines.length+1)))+'px sans-serif'
   lines.forEach((line,i)=>g.fillText(line,x+w/2,y+(i+.5)*h/lines.length,w*.92))
  }else if(['circle','line','arrow','check','cross'].includes(r.kind)){
   const {x,y,w,h}=r
   g.strokeStyle=r.color;g.lineWidth=2.5;g.lineCap='round';g.beginPath()
   if(r.kind==='circle')g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)
   else if(r.kind==='check'){g.moveTo(x,y+h*.55);g.lineTo(x+w*.38,y+h);g.lineTo(x+w,y)}
   else if(r.kind==='cross'){g.moveTo(x,y);g.lineTo(x+w,y+h);g.moveTo(x+w,y);g.lineTo(x,y+h)}
   else{
    const [a,b]=r.points[0],[u,v]=r.end,angle=Math.atan2(v-b,u-a)
    g.moveTo(a,b);g.lineTo(u,v)
    if(r.kind==='arrow')for(const d of [-.5,.5]){g.moveTo(u,v);g.lineTo(u-12*Math.cos(angle+d),v-12*Math.sin(angle+d))}
   }
   g.stroke()
  }else if(r.text){
   g.fillStyle=r.color;g.font=fontCSS(r);g.textBaseline='alphabetic'
   if(r.scan){
    const lines=r.text.split('\n'),h=r.h/lines.length
    const stretch=r.stretch||1
    g.translate(r.x,r.y);g.scale(stretch,1)
    lines.forEach((l,i)=>drawFitted(g,l,0,h*i,r.w/stretch,h))
   }else{
    g.translate(r.x,r.baseline);g.scale(r.stretch||1,1)
    r.text.split('\n').forEach((line,i)=>g.fillText(line,0,i*r.size*1.2))
   }
  }
  g.restore()
 }
}
export function activeMarks(model,edits){
 const skipped=new Set(model.items.filter(r=>edits[r.key]).flatMap(r=>r.ops))
 const text=model.items.filter(r=>!edits[r.key]?.removed&&(edits[r.key]||r.ops.some(n=>skipped.has(n))))
 return [...text.map(r=>({...r,...edits[r.key]})),...Object.values(edits).filter(r=>r.added&&r.page===model.index)]
}
async function editedPDF(f,edits){
 const src=await PDF.load(await bytes(f)),out=await PDF.create(),font=await out.embedFont(StandardFonts.Helvetica)
 await readPDF(f,async doc=>{
  for(let i=0;i<doc.numPages;i++){
   if(!Object.keys(edits).some(k=>k.startsWith(i+'.'))){out.addPage((await out.copyPages(src,[i]))[0]);continue}
   const m=await pageModel(doc,i,true)
   for(const e of Object.values(edits))if(e.scan&&e.page===i)m.items.push({...e,ops:[]})
   const scale=Math.min(2.6,Math.sqrt(15500000/(m.w*m.h))),c=await pdfSurface(doc,m,edits,scale),g=c.getContext('2d')
   const marks=activeMarks(m,edits)
   g.scale(scale,scale);drawMarks(g,marks)
   const img=await out.embedPng(await bytes(await encode(c)))
   const p=out.addPage([m.w,m.h]);p.drawImage(img,{width:m.w,height:m.h})
   if(m.displayRotation)p.setRotation(degrees(m.displayRotation))
   const layer=[...m.items.filter(r=>!edits[r.key]),...marks.filter(r=>r.text&&(r.added||edits[r.key]))]
   for(const r of layer){
    const url=safeURL(r.href||'')
    if(!url)continue
    const box=r.scan?r:bounds(r),a=(r.angle||0)*Math.PI/180
    const x=box.x+box.w/2,y=m.h-box.y-box.h/2
    const w=(Math.abs(box.w*Math.cos(a))+Math.abs(box.h*Math.sin(a)))/2
    const h=(Math.abs(box.h*Math.cos(a))+Math.abs(box.w*Math.sin(a)))/2
    p.node.addAnnot(out.context.register(out.context.obj({Type:'Annot',Subtype:'Link',Rect:[x-w,y-h,x+w,y+h],Border:[0,0,0],A:{S:'URI',URI:window.PDFLib.PDFString.of(url)}})))
   }
   searchLayer(p,font,layer.sort((a,b)=>a.baseline-b.baseline||a.x-b.x),m.h)
   c.width=0
  }
 })
 return out.save()
}

// Store one transparent drawing per annotated Office surface.
async function officeMarks(z,path,doc,edits,page=0){
 const marks=Object.values(edits||{}).filter(m=>m.added&&m.page===page)
 if(!marks.length)return
 const {W,H}=marks[0],c=document.createElement('canvas')
 c.width=W;c.height=H;drawMarks(c.getContext('2d'),marks)
 const ns='http://schemas.openxmlformats.org/',r=ns+'officeDocument/2006/relationships',a=ns+'drawingml/2006/',uid='pd'+crypto.randomUUID().replaceAll('-','')
 const base=path.split('/')[0],img=base+'/media/'+uid+'.png'
 z.file(img,await bytes(await encode(c)))
 const types=await read(z,'[Content_Types].xml')
 const override=(part,type)=>first(types,'Types').elements.push(el('Override',{PartName:'/'+part,ContentType:type}))
 override(img,'image/png')
 async function link(part,target,type){
  const idx=part.lastIndexOf('/')+1,file=part.slice(0,idx)+'_rels/'+part.slice(idx)+'.rels'
  const xml=z.file(file)?await read(z,file):parse('<Relationships xmlns="'+ns+'package/2006/relationships"/>')
  first(xml,'Relationships').elements.push(el('Relationship',{Id:uid,Type:r+'/'+type,Target:'/'+target}))
  save(z,file,xml)
 }
 const node=s=>parse(s).elements[0]
 const dims=(x,y)=>`cx="${Math.round(x)}" cy="${Math.round(y)}"`
 const pic=(tag,size,id)=>`<${tag}:pic xmlns:a="${a}main" xmlns:r="${r}" ${tag==='pic'?'xmlns:pic="'+a+'picture"':''}><${tag}:nvPicPr><${tag}:cNvPr id="${id}" name="PDFWITHLOVE overlay"/><${tag}:cNvPicPr/>${tag==='p'?'<p:nvPr/>':''}</${tag}:nvPicPr><${tag}:blipFill><a:blip r:embed="${uid}"/><a:stretch><a:fillRect/></a:stretch></${tag}:blipFill><${tag}:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></${tag}:spPr></${tag}:pic>`
 if(base==='xl'){
  const sheet=first(doc,'worksheet')
  let drawing=child(sheet,'drawing'),part,xml
  if(drawing){
   part=(await rels(z,path))[at(drawing,'r:id')]
   xml=await read(z,part)
   const ws=first(xml,'wsDr')
   if(ws&&!at(ws,'xmlns:xdr'))ws.attributes['xmlns:xdr']=a+'spreadsheetDrawing'
   check(first(xml,'xdr:wsDr')||ws,'Unsupported worksheet drawing. Remove annotations or use another workbook.')
  }else{
   part='xl/drawings/'+uid+'.xml'
   await link(path,part,'drawing')
   override(part,'application/vnd.openxmlformats-officedocument.drawing+xml')
   xml=parse(`<xdr:wsDr xmlns:xdr="${a}spreadsheetDrawing"/>`)
   const i=sheet.elements.findIndex(n=>['legacyDrawing','legacyDrawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst'].includes(n.name))
   sheet.elements.splice(i<0?sheet.elements.length:i,0,node(`<drawing xmlns:r="${r}" r:id="${uid}"/>`))
  }
  await link(part,img,'image')
  const size=dims(W*9525,H*9525),id=Math.max(1,...[...all(xml,'xdr:cNvPr'),...all(xml,'cNvPr')].map(n=>+at(n,'id')))+1
  ;(first(xml,'xdr:wsDr')||first(xml,'wsDr')).elements.push(node(`<xdr:absoluteAnchor><xdr:pos x="0" y="0"/><xdr:ext ${size}/>${pic('xdr',size,id)}<xdr:clientData/></xdr:absoluteAnchor>`))
  save(z,part,xml)
 }else{
  await link(path,img,'image')
  if(base==='ppt'){
   const tree=first(doc,'p:spTree'),id=Math.max(1,...all(doc,'p:cNvPr').map(n=>+at(n,'id')))+1
   const i=tree.elements.findIndex(n=>n.name==='p:extLst')
   tree.elements.splice(i<0?tree.elements.length:i,0,node(pic('p',dims(W*12700,H*12700),id)))
  }else{
   const pg=first(doc,'w:pgSz'),size=dims((+at(pg,'w:w')||12240)*635,(+at(pg,'w:h')||15840)*635)
   const used=new Set(all(doc,'wp:docPr').map(n=>+at(n,'id')))
   let id=1
   while(used.has(id))id++
   const p=first(doc,'w:p')||ensure(first(doc,'w:body'),'w:p',{},true)
   p.elements.push(node(`<w:r><w:drawing><wp:anchor xmlns:wp="${a}wordprocessingDrawing" xmlns:a="${a}main" simplePos="0" relativeHeight="251659264" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent ${size}/><wp:wrapNone/><wp:docPr id="${id}" name="PDFWITHLOVE marks"/><a:graphic><a:graphicData uri="${a}picture">${pic('pic',size,id)}</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`))
  }
 }
 save(z,'[Content_Types].xml',types)
}

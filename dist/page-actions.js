// Page edits operate on the current local export. The editor retains the
// previous file and edit snapshot so that structural changes can be undone.
export function pageRange(text,total){
 const pages=new Set()
 for(const part of text.split(',')){
  const match=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
  if(!match)throw Error('Enter pages like 2, 5-8.')
  const start=Number(match[1]),end=Number(match[2]??start)
  if(start<1||end<start||end>total)throw Error('Choose pages from 1 to '+total+'.')
  for(let n=start;n<=end;n++)pages.add(n-1)
 }
 return pages
}

function resizePage(page,options){
 const {box,width,height}=options
 if(![width,height].every(n=>Number.isFinite(n)&&n>=10&&n<=14400))throw Error('Choose dimensions between 10 and 14,400 points.')
 const {x,y,width:w,height:h}=page.getCropBox()
 const angle=(page.getRotation().angle%360+360)%360
 // Screen rectangles start at top left, PDF user space starts at bottom left.
 const {l,t,r,b}=box
 const [left,bottom,right,top]=({
  0:[l,1-b,r,1-t],90:[t,l,b,r],180:[1-r,t,1-l,b],270:[1-b,1-r,1-t,1-l]
 })[angle]
 const [W,H]=angle%180?[height,width]:[width,height]
 const sx=W/((right-left)*w),sy=H/((top-bottom)*h)
 const dx=-(x+w*left)*sx,dy=-(y+h*bottom)*sy
 page.scaleContent(sx,sy)
 page.translateContent(dx,dy)
 page.scaleAnnotations(sx,sy)
 const {PDFArray,PDFName,PDFNumber}=window.PDFLib
 const notes=page.node.Annots()
 for(let i=0;i<(notes?.size()||0);i++){
  const annot=notes.lookup(i)
  for(const key of ['Rect','QuadPoints','L','Vertices']){
   const points=annot.lookup(PDFName.of(key))
   if(points instanceof PDFArray)for(let j=0;j<points.size();j++){
    const value=points.lookup(j)
    if(value instanceof PDFNumber)points.set(j,PDFNumber.of(value.asNumber()+(j%2?dy:dx)))
   }
  }
 }
 page.setMediaBox(0,0,W,H)
 page.setCropBox(0,0,W,H)
 for(const key of ['ArtBox','BleedBox','TrimBox'])if(page.node.has(PDFName.of(key)))page['set'+key](0,0,W,H)
}

export async function changePages(file,index,action,data){
 const {PDFDocument,degrees}=window.PDFLib
 const doc=await PDFDocument.load(await file.arrayBuffer())
 const count=doc.getPageCount()
 const page=doc.getPage(index)
 switch(action){
  case 'blank':{
   const {width,height}=page.getCropBox()
   doc.insertPage(++index,page.getRotation().angle%180?[height,width]:[width,height])
   break
  }
  case 'rotate':page.setRotation(degrees((page.getRotation().angle+90)%360));break
  case 'duplicate':{
   const [copy]=await doc.copyPages(doc,[index])
   doc.insertPage(++index,copy)
   break
  }
  case 'delete':
   if(count===1)throw Error('Keep at least one page.')
   doc.removePage(index)
   index=Math.min(count-2,index)
   break
  case 'up':case 'down':{
   const next=index+(action==='up'?-1:1)
   if(next<0||next>=count)throw Error('Page is already at the edge.')
   doc.removePage(index)
   doc.insertPage(next,page)
   index=next
   break
  }
  case 'merge':
   for(const extra of data){
    const other=await PDFDocument.load(await extra.arrayBuffer())
    if(other.getPageCount()+doc.getPageCount()>100)throw Error('Merge up to 100 pages at a time.')
    for(const p of await doc.copyPages(other,other.getPageIndices()))doc.addPage(p)
   }
   index=count
   break
  case 'crop':
   for(const i of data.pages)resizePage(doc.getPage(i),data)
   break
  default:throw Error('Unknown page action.')
 }
 if(doc.getPageCount()>100)throw Error('The editor supports up to 100 pages.')
 return {file:new File([await doc.save()],file.name,{type:'application/pdf'}),index}
}

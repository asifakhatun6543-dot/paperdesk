// A DOCX run is a formatting boundary, not a selection boundary.
// Hard breaks, tabs, fields and paragraph changes (including cells) stay separate.
export function wordLines(items){
 const result=[]
 for(const item of items){
  const previous=result.at(-1)
  if(!previous||item.line!==previous.line){
   result.push({...item,parts:[item]})
  }else{
   previous.text+=item.text
   previous.parts.push(item)
  }
 }
 return result
}

// Keep unchanged prefix and suffix in their original styled XML runs.
// Insert the new portion once, at the start of the replacement.
export function wordChanges(lines,edits){
 const out={...edits}
 for(const {key,parts,text} of lines){
  const change=edits[key]
  if(!change||parts.length===1)continue
  const value=change.text??text
  const before=Array.from(text),after=Array.from(value)
  let start=0,end=0
  while(start<before.length&&before[start]===after[start])start++
  while(end<Math.min(before.length,after.length)-start&&before.at(-1-end)===after.at(-1-end))end++
  let pos=0
  for(const part of parts){
   const chars=Array.from(part.text),next=pos+chars.length
   const head=chars.slice(0,Math.max(0,start-pos))
   const insert=(start>=pos&&start<next)||(start===before.length&&next===start)
   if(insert)head.push(after.slice(start,after.length-end).join(''))
   const tail=chars.slice(Math.max(0,before.length-end-pos))
   out[part.key]={...change,text:head.join('')+tail.join('')}
   pos=next
  }
 }
 return out
}

// Word requires a distinct non-visual drawing ID for each placement,
// even if two pictures share the same media file. Preserve valid IDs.
export function repairWordDrawings(nodes){
 const used=new Set(),invalid=[]
 for(const node of nodes){
  const raw=node.attributes?.id,id=Number(raw)
  if(!/^\d+$/.test(raw)||id>4294967295||used.has(id))invalid.push(node)
  else used.add(id)
 }
 let next=1
 for(const node of invalid){
  while(used.has(next))next++
  node.attributes??={}
  node.attributes.id=String(next++)
 }
 let changed=invalid.length>0
 for(const {attributes} of nodes){
  if(!attributes.name?.trim()){
   attributes.name='Picture '+attributes.id
   changed=true
  }
  if(attributes.title===''){delete attributes.title;changed=true}
 }
 return changed
}

// Keep tabs, hard breaks, supplementary Unicode and international scripts.
// Nulls and other XML 1.0 forbidden characters can occur in extracted PDF text.
export function wordText(value){
 return String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu,'')
}

const propertyOrder='rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath rPrChange'.split(' ')
const order=new Map(propertyOrder.map((key,i)=>['w:'+key,i]))
export function orderRunProperties(props){
 const known=props.elements.filter(n=>order.has(n.name))
 known.sort((a,b)=>order.get(a.name)-order.get(b.name))
 let index=0
 props.elements=props.elements.map(n=>order.has(n.name)?known[index++]:n)
}

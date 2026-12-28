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

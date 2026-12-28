// Read the current main text story or current slide list only. Never execute
// macros or follow external references in binary Office documents.
const valid=ok=>{if(!ok)throw Error('Unsupported or damaged Office file. Try saving as DOCX or PPTX first.')}
const utf=new TextDecoder('utf-16le'),ansi=new TextDecoder('windows-1252')
const data=b=>new DataView(b.buffer,b.byteOffset,b.length)
const clean=s=>s.replace(/[\x00-\x08\x0e-\x1f\ufffe\uffff]/g,'')
function compound(bytes){
 const h=data(bytes)
 valid(bytes.length>=512&&h.getUint32(0)===0xd0cf11e0&&h.getUint32(4)===0xa1b11ae1)
 const size=2**h.getUint16(30,true),limit=Math.floor(bytes.length/size)-1
 valid((size===512||size===4096)&&h.getUint16(32,true)===6&&limit>0)
 const u=i=>h.getUint32(i,true)
 const sector=i=>{valid(i<limit);return bytes.subarray((i+1)*size,(i+2)*size)}
 const fat=[],seen=new Set(),count=u(44)
 valid(count<=limit)
 function add(n){if(fat.length<count){valid(!seen.has(n));seen.add(n);fat.push(data(sector(n)))}}
 for(let i=0;i<109;i++)add(u(76+i*4))
 let next=u(68)
 while(fat.length<count){
  valid(!seen.has(next));seen.add(next)
  const d=data(sector(next))
  for(let i=0;i<size-4;i+=4)add(d.getUint32(i,true))
  next=d.getUint32(size-4,true)
 }
 let mini,miniFat
 function chain(n,length,small=false){
  const unit=small?64:size,parts=[],visited=new Set()
  valid(length===undefined||length<=bytes.length)
  while(n!==0xfffffffe&&(length===undefined||parts.length*unit<length)){
   valid(!visited.has(n));visited.add(n)
   if(small){
    valid((n+1)*64<=mini.length&&n*4+4<=miniFat.byteLength)
    parts.push(mini.subarray(n*64,n*64+64));n=miniFat.getUint32(n*4,true)
   }else{
    parts.push(sector(n))
    const table=fat[Math.floor(n*4/size)]
    valid(table);n=table.getUint32(n*4%size,true)
   }
  }
  const result=new Uint8Array(length??parts.length*unit)
  valid(result.length<=parts.length*unit)
  parts.forEach((part,i)=>result.set(part.subarray(0,result.length-i*unit),i*unit))
  return result
 }
 const directory=chain(u(48)),dir=data(directory),entries=new Map()
 for(let i=0;i+128<=directory.length;i+=128){
  const len=dir.getUint16(i+64,true),kind=directory[i+66]
  if((kind!==2&&kind!==5)||len<2||len>64)continue
  const name=utf.decode(directory.subarray(i,i+len-2))
  const start=dir.getUint32(i+116,true),length=dir.getUint32(i+120,true)
  if(kind===5&&i===0)mini=chain(start,length)
  if(kind===2&&!entries.has(name))entries.set(name,{start,length})
 }
 miniFat=data(chain(u(60),u(64)*size))
 return name=>{
  const e=entries.get(name);valid(e&&e.length)
  return chain(e.start,e.length,e.length<4096)
 }
}
export function legacyDoc(bytes){
 const stream=compound(bytes),word=stream('WordDocument'),fib=data(word)
 valid(word.length>=426&&fib.getUint16(0,true)===0xa5ec)
 const flags=fib.getUint16(10,true),length=fib.getUint32(76,true)
 valid(!(flags&0x8100)&&length<=word.length)
 const table=stream(flags&512?'1Table':'0Table'),view=data(table)
 let pos=fib.getUint32(418,true)
 const end=pos+fib.getUint32(422,true)
 valid(end<=table.length)
 while(pos<end&&table[pos]===1)pos+=3+view.getUint16(pos+1,true)
 valid(table[pos]===2)
 const size=view.getUint32(pos+1,true),pieces=(size-4)/12
 pos+=5
 valid(Number.isInteger(pieces)&&pieces>0&&pos+size<=end)
 const runs=[]
 for(let i=0;i<pieces;i++){
  const cp=view.getUint32(pos+i*4,true)
  if(cp>=length)break
  const len=Math.min(length,view.getUint32(pos+i*4+4,true))-cp
  const fc=view.getUint32(pos+4*(pieces+1)+i*8+2,true),compressed=fc&0x40000000
  const start=(fc&0x3fffffff)/(compressed?2:1),stop=start+len*(compressed?1:2)
  valid(len>=0&&stop<=word.length&&Number.isInteger(start))
  runs.push((compressed?ansi:utf).decode(word.subarray(start,stop)))
 }
 const text=runs.join('').replace(/\x13[^\x14\x15]*(?:\x14|\x15)/g,'').replace(/[\x07\x0b\x0c]/g,'\n')
 valid(text.trim())
 return clean(text).split(/\r\n?|\n/)
}
export function legacyPpt(bytes){
 const stream=compound(bytes),ppt=stream('PowerPoint Document'),v=data(ppt)
 const u=i=>v.getUint32(i,true)
 function record(at,limit=ppt.length){
  valid(at+8<=limit)
  const ver=v.getUint16(at,true),type=v.getUint16(at+2,true),start=at+8,end=start+u(at+4)
  valid(end<=limit)
  return {type,start,end,container:(ver&15)===15,instance:ver>>4}
 }
 function* children(r){
  for(let i=r.start;i<r.end;){
   const c=record(i,r.end);yield c;i=c.end
  }
 }
 const current=data(stream('Current User')),persist=new Map(),visited=new Set()
 let at=current.getUint32(16,true),root
 do{
  valid(!visited.has(at));visited.add(at)
  const edit=record(at)
  valid(edit.type===4085&&edit.end-edit.start>=20)
  root??=u(edit.start+16)
  const dir=record(u(edit.start+12))
  valid([6001,6002].includes(dir.type)&&!visited.has(dir.start));visited.add(dir.start)
  for(let p=dir.start;p<dir.end;){
   const n=u(p)>>>20,id=u(p)&0xfffff
   p+=4;valid(p+n*4<=dir.end)
   for(let i=0;i<n;i++,p+=4)if(!persist.has(id+i))persist.set(id+i,u(p))
  }
  at=u(edit.start+8)
 }while(at)
 const doc=record(persist.get(root)),slides=[],used=new Set()
 valid(doc.type===1000)
 function collect(rec,lines,depth=0){
  valid(depth<40)
  if(rec.type===4000||rec.type===4008){
   const text=(rec.type===4000?utf:ansi).decode(ppt.subarray(rec.start,rec.end))
   lines.push(...clean(text).split(/[\r\n\v]/).filter(Boolean))
  }else if(rec.container)for(const c of children(rec))collect(c,lines,depth+1)
 }
 for(const list of children(doc)){
  if(list.type!==4080||list.instance!==0)continue
  for(const node of children(list)){
   if(node.type===1011){
    const offset=persist.get(u(node.start))
    valid(!used.has(offset)&&slides.length<1000);used.add(offset)
    const slide=record(offset);valid(slide.type===1006)
    slides.push({slide,lines:[]})
   }else if(slides.length)collect(node,slides.at(-1).lines)
  }
 }
 const result=slides.map(({slide,lines})=>{
  const extra=[];collect(slide,extra)
  const seen=new Set(lines)
  return lines.concat(extra.filter(s=>!seen.has(s)))
 })
 valid(result.some(rows=>rows.length))
 return result
}

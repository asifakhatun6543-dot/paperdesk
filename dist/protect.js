// ISO 32000-2, 7.6.4 standard security handler, revision 6. Encryption only.
// The native Web Crypto provider performs all AES and digest operations.
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const concat=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(let p of parts){out.set(p,i);i+=p.length}return out}
const hex=a=>PDFLib.PDFHexString.of(Array.from(a,x=>x.toString(16).padStart(2,'0')).join(''))
const sha=async (bits,a)=>new Uint8Array(await crypto.subtle.digest('SHA-'+bits,a))
const aesKey=raw=>crypto.subtle.importKey('raw',raw,'AES-CBC',false,['encrypt'])
async function encryptBlocks(raw,plain,iv=new Uint8Array(16)){
 if(plain.length%16)throw Error('Unexpected block size.')
 return new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv},await aesKey(raw),plain)).slice(0,plain.length)
}
async function derive(pass,salt,u){
 let h=await sha(256,concat(pass,salt,u)),i=0,e
 do{
  const t=concat(pass,h,u),b=new Uint8Array(t.length*64)
  for(let j=0;j<64;j++)b.set(t,j*t.length)
  e=await encryptBlocks(h.slice(0,16),b,h.slice(16,32))
  h=await sha([256,384,512][e.slice(0,16).reduce((s,n)=>s+n,0)%3],e)
  i++
 }while(i<64||e[e.length-1]>i-32)
 return h.slice(0,32)
}
export async function protect(f,password){
 if(!/^[\x20-\x7e]{12,40}$/.test(password)||!password.trim())throw Error('Choose a password with 12–40 printable ASCII characters.')
 if(!crypto.subtle)throw Error('Open PDFWITHLOVE over HTTPS.')
 const {PDFDocument,PDFString,PDFHexString,PDFDict,PDFArray,PDFRawStream,PDFName}=PDFLib
 const src=await PDFDocument.load(await f.arrayBuffer(),{updateMetadata:false})
 if(src.getPageCount()>100)throw Error('Choose up to 100 pages.')
 const plain=await PDFDocument.create({updateMetadata:false})
 for(const page of await plain.copyPages(src,src.getPageIndices()))plain.addPage(page)
 const pdf=await PDFDocument.load(await plain.save({useObjectStreams:false,updateFieldAppearances:false}),{updateMetadata:false})
 const ctx=pdf.context,fileKey=random(32),key=await aesKey(fileKey),empty=new Uint8Array()
 async function entry(pass,u=empty){
  const v=random(8),k=random(8)
  return [concat(await derive(pass,v,u),v,k),await encryptBlocks(await derive(pass,k,u),fileKey)]
 }
 const [u,ue]=await entry(new TextEncoder().encode(password))
 const [o,oe]=await entry(new TextEncoder().encode(Array.from(random(20),x=>x.toString(16).padStart(2,'0')).join('')),u)
 const perms=await encryptBlocks(fileKey,concat(new Uint8Array([252,255,255,255,255,255,255,255,84,97,100,98]),random(4)))
 async function seal(b){
  const iv=random(16)
  return concat(iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv},key,b)))
 }
 const visited=new WeakSet()
 async function visit(x){
  if(x instanceof PDFString||x instanceof PDFHexString)return hex(await seal(x.asBytes()))
  if(visited.has(x))return x
  if(x instanceof PDFRawStream){
   visited.add(x);await visit(x.dict);x.contents=await seal(x.getContents())
  }else if(x instanceof PDFDict){
   visited.add(x);for(const [name,v] of x.entries())x.set(name,await visit(v))
  }else if(x instanceof PDFArray){
   visited.add(x);for(let i=0;i<x.size();i++)x.set(i,await visit(x.get(i)))
  }else if(x?.constructor?.name==='PDFInvalidObject'||x instanceof PDFLib.PDFStream)throw Error('Unsupported PDF object. Try a flattened copy.')
  return x
 }
 for(const [ref,object] of ctx.enumerateIndirectObjects())ctx.assign(ref,await visit(object))
 pdf.catalog.set(PDFName.of('Extensions'),ctx.obj({ADBE:{BaseVersion:'1.7',ExtensionLevel:8}}))
 ctx.trailerInfo.ID=ctx.obj([hex(random(16)),hex(random(16))])
 ctx.trailerInfo.Encrypt=ctx.register(ctx.obj({Filter:'Standard',V:5,R:6,Length:256,P:-4,EncryptMetadata:true,U:hex(u),UE:hex(ue),O:hex(o),OE:hex(oe),Perms:hex(perms),CF:{StdCF:{AuthEvent:'DocOpen',CFM:'AESV3',Length:32}},StmF:'StdCF',StrF:'StdCF'}))
 return pdf.save({useObjectStreams:false,updateFieldAppearances:false})
}

// Text utilities never evaluate input or inject a preview into the page.
const requireValue=(valid,message)=>{if(!valid)throw Error(message)}
const bytes=s=>new TextEncoder().encode(s)
const decode=data=>new TextDecoder('utf-8',{fatal:true}).decode(data)
const json=obj=>JSON.stringify(obj,null,2)
const rows=s=>s.split(/\r?\n/)
const asBase64=data=>{
 let binary=''
 for(let i=0;i<data.length;i+=32768)binary+=String.fromCharCode(...data.subarray(i,i+32768))
 return btoa(binary)
}
// Format the original tokens to preserve large integers and repeated keys.
function formatJSON(source,indent){
 JSON.parse(source)
 const tokens=source.match(/"(?:\\.|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/g)
 let result='',depth=0
 const line=()=>indent?'\n'+indent.repeat(depth):''
 tokens.forEach((token,i)=>{
  if('[{'.includes(token)){
   result+=token
   depth++
   if(!']}'.includes(tokens[i+1]))result+=line()
  }else if(']}'.includes(token)){
   depth--
   if(!'[{'.includes(tokens[i-1]))result+=line()
   result+=token
  }else result+=token+(token===','?line():token===':'&&indent?' ':'')
 })
 return result
}
function cssColor(value){
 const [r,g,b]=value.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
 const h=!d?0:max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4
 const s=d?d/(1-Math.abs(2*l-1)):0
 return value+'\nrgb('+[r,g,b].map(x=>Math.round(x*255)).join(', ')+')\nhsl('+Math.round((h*60+360)%360)+', '+Math.round(100*s)+'%, '+Math.round(100*l)+'%)'
}
export async function developer(id,o,file){
 const x=o.source,encode=o.mode==='Encode'
 if(x!==undefined)requireValue(x.length,'Enter some input first.')
 switch(id){
  case 'jsonformat':return formatJSON(x,o.indent==='Tab'?'\t':' '.repeat(parseInt(o.indent)))
  case 'jsonmin':return formatJSON(x,'')
  case 'jsoncheck':{
   const data=JSON.parse(x)
   return 'Valid JSON · '+(Array.isArray(data)?data.length+' array items':data===null?'null':typeof data==='object'?Object.keys(data).length+' keys':typeof data)
  }
  case 'jsoncsv': case 'csvjson':{
   const {default:csv}=await import('./assets/papaparse.js?v=b23df50ee868')
   if(id==='csvjson'){
    const data=csv.parse(x,{header:true,skipEmptyLines:true,delimiter:','})
    requireValue(!data.errors.length,data.errors[0]?.message)
    requireValue(!data.meta.renamedHeaders&&!data.meta.fields.includes('__proto__'),'Use unique column names without __proto__.')
    return json(data.data)
   }
   const records=JSON.parse(x)
   requireValue(Array.isArray(records)&&records.length&&records.every(r=>r&&typeof r==='object'&&!Array.isArray(r)),'Enter a JSON array of objects.')
   const fields=[...new Set(records.flatMap(Object.keys))]
   requireValue(fields.length,'Include at least one key.')
   return csv.unparse({fields,data:records.map(r=>fields.map(k=>!Object.hasOwn(r,k)?'':typeof r[k]==='object'?JSON.stringify(r[k]):r[k]))},{escapeFormulae:true})
  }
  case 'jsonlines':{
   if(o.mode==='Lines to array')return json(rows(x).filter(l=>l.trim()).map(l=>JSON.parse(l)))
   const list=JSON.parse(x)
   requireValue(Array.isArray(list),'Enter a JSON array.')
   return list.map(r=>JSON.stringify(r)).join('\n')
  }
  case 'htmlformat': case 'cssformat': case 'jsformat':{
   const {default:format}=await import('./assets/js-beautify.js?v=8b855357a542')
   return format[id.replace('format','')](x,{indent_size:2,unescape_strings:false})
  }
  case 'xmlcheck':{
   requireValue(!/<!DOCTYPE/i.test(x),'Remove the DOCTYPE before checking XML.')
   const doc=new DOMParser().parseFromString(x,'application/xml')
   const error=doc.querySelector('parsererror')
   requireValue(!error,error?.textContent)
   return 'Well-formed XML · Root <'+doc.documentElement.nodeName+'>'
  }
  case 'base64':return encode?asBase64(bytes(x)):decode(Uint8Array.from(atob(x),c=>c.charCodeAt(0)))
  case 'filedata':return 'data:'+(file.type||'application/octet-stream')+';base64,'+asBase64(new Uint8Array(await file.arrayBuffer()))
  case 'urlcode':return encode?encodeURIComponent(x):decodeURIComponent(x)
  case 'urlparts':{
   const u=new URL(x)
   return json({protocol:u.protocol,host:u.hostname,port:u.port,path:u.pathname,query:[...u.searchParams],fragment:u.hash})
  }
  case 'entities':{
   if(encode)return x.replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
   const area=document.createElement('textarea')
   area.innerHTML=x.replaceAll('<','&lt;')
   return area.value
  }
  case 'uuid':return Array.from({length:Number(o.count)},()=>crypto.randomUUID()).join('\n')
  case 'timestamp':{
   const d=new Date(o.mode==='ISO date'?x.trim():Number(x)*(o.mode==='Seconds'?1000:1))
   requireValue(x.trim()&&Number.isFinite(+d),'Check the timestamp or ISO date.')
   return ['UTC  '+d.toISOString(),'Local  '+d.toLocaleString(),'Seconds  '+Math.floor(+d/1000),'Milliseconds  '+(+d)].join('\n')
  }
  case 'radix':{
   const val=x.trim().replace(/^[+-]/,'')
   requireValue(({2:/^[01]+$/,8:/^[0-7]+$/,10:/^\d+$/,16:/^[a-f\d]+$/i})[o.base].test(val),'Invalid digits for base '+o.base)
   const n=BigInt(({2:'0b',8:'0o',10:'',16:'0x'})[o.base]+val)*(x.trim().startsWith('-')?-1n:1n)
   return [2,8,10,16].map(b=>'Base '+b+'  '+n.toString(b)).join('\n')
  }
  case 'colorcode':return cssColor(o.color)
  case 'slug':case 'caseconvert':{
   if(o.mode==='UPPERCASE')return x.toUpperCase()
   if(o.mode==='lowercase')return x.toLowerCase()
   const words=x.normalize('NFC').replace(/(\p{Ll})(\p{Lu})/gu,'$1 $2').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)
   requireValue(words,'Use letters or numbers.')
   if(id==='slug'||o.mode==='kebab-case')return words.join('-')
   if(o.mode==='snake_case')return words.join('_')
   return words.map((w,i)=>i===0&&o.mode==='camelCase'?w:w[0].toUpperCase()+w.slice(1)).join('')
  }
  case 'textdiff':{
   const left=rows(x),right=rows(o.other),diff=[]
   for(let i=0;i<Math.max(left.length,right.length);i++)if(left[i]!==right[i])diff.push('Line '+(i+1)+'\n− '+(left[i]??'')+'\n+ '+(right[i]??''))
   return diff.join('\n\n')||'Identical lines'
  }
  case 'unicode':return o.mode==='Text to codes'?[...x].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' '):x.trim().split(/\s+/).map(c=>{
   requireValue(/^(?:U\+)?[\da-f]{1,6}$/i.test(c),'Use space-separated codes such as U+0041.')
   return String.fromCodePoint(parseInt(c.replace(/^U\+/i,''),16))
  }).join('')
  case 'hextext':{
   if(encode)return Array.from(bytes(x),n=>n.toString(16).padStart(2,'0')).join(' ')
   const hex=x.replace(/\s/g,'')
   requireValue(/^(?:[\da-f]{2})+$/i.test(hex),'Use pairs of hexadecimal digits.')
   return decode(Uint8Array.from(hex.match(/../g),v=>parseInt(v,16)))
  }
  case 'jsonescape':{
   if(encode)return JSON.stringify(x)
   const value=JSON.parse(x)
   requireValue(typeof value==='string','Enter a quoted JSON string.')
   return value
  }
  case 'sortlines':{
   const collator=new Intl.Collator(undefined,{numeric:o.sort==='Numeric'})
   const sorted=rows(x).sort(collator.compare)
   return (o.mode==='Ascending'?sorted:sorted.reverse()).join('\n')
  }
  default:throw Error('Unknown developer tool.')
 }
}
export async function utility(t,file,opts){
 const o={...opts}
 for(const f of t.fields){
  const v=o[f.name]??f.value
  if(f.kind==='number')requireValue(v!==''&&Number.isInteger(+v)&&+v>=f.low&&+v<=f.high,'Check '+f.label+'.')
  o[f.name]=v
 }
 let data
 if(t.group==='Developer')data=await developer(t.id,o,file)
 else if(t.group==='QR codes')data=await (await import('./qr.js?v=7e4367d3821e')).qrOutput(t.id,o,file)
 else data=await (await import('./media.js?v=81fe95e98627')).mediaOutput(t.id,o,file)
 const type=data.type||({json:'application/json',csv:'text/csv',zip:'application/zip'}[t.out]||'text/plain')
 return new File([data],t.id+'.'+t.out,{type})
}

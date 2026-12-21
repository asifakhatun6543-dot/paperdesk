import qr from './assets/qrcode-generator.js?v=e30f88c2ff02'
qr.stringToBytes=qr.stringToBytesFuncs['UTF-8']
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const enc=encodeURIComponent
const clean=s=>s.replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n')
export function payload(id,o){
 const phone=(o.phone||'').replace(/[ ()-]/g,'')
 if(o.phone!=null)check(/^\+?[1-9]\d{5,14}$/.test(phone),'Include the country code and phone number.')
 if(o.email!=null)check(/^[^@\s]+@[^@\s]+$/.test(o.email),'Enter an email address.')
 if(o.name!=null)check(o.name.trim(),'Enter a name.')
 switch(id){
  case 'qrcode':{
   const url=new URL(o.url)
   check(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password,'Enter a web link without credentials.')
   return url.href
  }
  case 'qrwifi':{
   const escape=s=>s.replace(/([\\;,":])/g,'\\$1')
   check(o.ssid&& (o.auth==='Open'||o.key),'Enter your Wi-Fi name and key.')
   return 'WIFI:T:'+(o.auth==='Open'?'nopass':o.auth)+';S:'+escape(o.ssid)+';'+(o.auth==='Open'?'':'P:'+escape(o.key)+';')+'H:'+(o.hidden==='Yes')+';;'
  }
  case 'qrcard':return ['BEGIN:VCARD','VERSION:3.0','N:;'+clean(o.name)+';;;','FN:'+clean(o.name),'TEL:'+phone,'EMAIL:'+clean(o.email),'END:VCARD'].join('\r\n')
  case 'qrmail':return 'mailto:'+enc(o.email).replace('%40','@')+'?subject='+enc(o.subject)+'&body='+enc(o.text)
  case 'qrtel':return 'tel:'+phone
  case 'qrsms':return 'sms:'+phone+'?body='+enc(o.text)
  case 'qrchat':return 'https://wa.me/'+phone.replace('+','')+'?text='+enc(o.text)
  case 'qrgeo':{
   check(o.lat.trim()&&o.lng.trim()&&Math.abs(+o.lat)<=90&&Math.abs(+o.lng)<=180,'Check the latitude and longitude.')
   return 'https://www.google.com/maps/search/?api=1&query='+Number(o.lat)+','+Number(o.lng)
  }
  case 'qrevent':{
   check(o.start&&o.end&&o.end>o.start,'Choose an end time after the start.')
   const stamp=v=>v.slice(0,16).replace(/[-:]/g,'')+'00'
   return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDFWITHLOVE//QR//EN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@pdfwithlove.in','DTSTAMP:'+stamp(new Date().toISOString())+'Z','DTSTART:'+stamp(o.start),'DTEND:'+stamp(o.end),'SUMMARY:'+clean(o.name),'LOCATION:'+clean(o.place),'END:VEVENT','END:VCALENDAR'].join('\r\n')
  }
  default:return o.text
 }
}
export function matrix(value,ecc){
 check(value.trim(),'Enter text to encode.')
 const code=qr(0,ecc)
 try{code.addData(value);code.make()}catch{throw Error('Too much text for one code. Try shorter text or less error correction.')}
 return code
}
async function render(value,o){
 const code=matrix(value,o.ecc),n=code.getModuleCount(),width=n+8
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=+o.size
 const ctx=canvas.getContext('2d'),cell=Math.floor(canvas.width/width),offset=Math.floor((canvas.width-n*cell)/2)
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle=o.ink
 let path=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x)){
  if(o.svg)path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'
  else ctx.fillRect(offset+x*cell,offset+y*cell,cell,cell)
 }
 if(o.svg)return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width}" width="${canvas.width}" height="${canvas.height}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="${o.ink}" d="${path}"/></svg>`],{type:'image/svg+xml'})
 return new Promise((done,fail)=>canvas.toBlob(blob=>blob?done(blob):fail(Error('PNG export failed.'))))
}
async function scan(file){
 const {default:read}=await import('./assets/jsqr.js?v=37a6f1fd8631')
 const image=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const scale=Math.min(1,2500/Math.max(image.width,image.height))
  canvas.width=image.width*scale
  canvas.height=image.height*scale
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height)
  const result=read(data,width,height)
  check(result,'No QR code found. Crop closer and use a sharp, well-lit image.')
  return result.data
 }finally{image.close()}
}
export async function qrOutput(id,o,file){
 if(id==='qrscan')return scan(file)
 check(/^#[0-9a-f]{6}$/i.test(o.ink),'Choose a color.')
 const [r,g,b]=o.ink.slice(1).match(/../g).map(n=>parseInt(n,16))
 check(.299*r+.587*g+.114*b<155,'Choose a darker code color for easier scanning.')
 if(id==='qrbulk'){
  const list=o.text.split(/\r?\n/).filter(row=>row.trim())
  check(list.length&&list.length<=100,'Enter 1 to 100 lines per batch.')
  const zip=new JSZip()
  for(const [i,value] of list.entries())zip.file('qr-'+String(i+1).padStart(3,'0')+'.png',await render(value,o))
  return zip.generateAsync({type:'blob'})
 }
 return render(payload(id,o),{...o,svg:id==='qrsvg'})
}

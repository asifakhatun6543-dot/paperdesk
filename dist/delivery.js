// Invitations identify the attached copy. The document never travels in the URL.
async function fingerprint(file){
 const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
}
export function invitation(hash){
 const m=/^#pwl=(sign|fill)\.([a-f0-9]{64})$/.exec(hash)
 return m&&{mode:m[1],digest:m[2]}
}
export function receiveRequest(request,open){
 const d=document.createElement('dialog'),sign=request.mode==='sign'
 d.className='deliveryDesk'
 d.setAttribute('aria-label','Document request')
 d.innerHTML='<div class="deliveryTitle"><strong>'+(sign?'Sign a document':'Fill out a document')+'</strong><button aria-label="Close">×</button></div><div class="deliveryBody"><p>Choose the PDF sent with this link. Only open files from someone you trust.</p><label>Attached PDF<input type="file" accept=".pdf,application/pdf"></label><p>'+(sign?'Create your signature and click the page to place it.':'Click the page to add text. Use Check for checkboxes.')+' Download your finished copy and return it to the sender.</p><output role="status"></output><button class="deliveryPrimary">Open to '+(sign?'sign':'fill')+'</button></div>'
 document.body.append(d)
 d.onclose=()=>d.remove()
 d.querySelector('button').onclick=()=>d.close()
 const submit=d.querySelector('.deliveryPrimary'),note=d.querySelector('output')
 submit.onclick=async()=>{
  const file=d.querySelector('input').files[0]
  if(!file){note.textContent='Choose the PDF attachment first.';return}
  submit.disabled=true
  try{
   if(await fingerprint(file)!==request.digest){note.textContent='This copy does not match the link. Choose the original PDF attachment.';return}
   if(d.open){d.close();open(file,request.mode)}
  }catch{note.textContent='Could not read this PDF. Try opening it again.'}
  finally{submit.disabled=false}
 }
 d.showModal()
}
function base64(bytes){
 let result=''
 for(let i=0;i<bytes.length;i+=24576)result+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))
 return result
}
export async function mailDraft(file,to,title,body){
 const boundary='pwl-'+crypto.randomUUID()
 const text=new TextEncoder()
 const filename=file.name.replace(/[^a-z0-9._ -]/ig,'_')
 const type=/^[\w.-]+\/[\w.+-]+$/.test(file.type)?file.type:'application/octet-stream'
 const headers=['X-Unsent: 1',...(to?['To: '+to.replace(/[\r\n]/g,'')]:[]),'Subject: =?UTF-8?B?'+base64(text.encode(title))+'?=','MIME-Version: 1','Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,'Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',base64(text.encode(body)).replace(/.{76}/g,'$&\r\n'),'','--'+boundary,'Content-Type: '+type,'Content-Disposition: attachment; filename="'+filename+'"','Content-Transfer-Encoding: base64','','']
 const chunks=[headers.join('\r\n')]
 for(let i=0;i<file.size;i+=57*4096){
  const bytes=new Uint8Array(await file.slice(i,i+57*4096).arrayBuffer())
  chunks.push(base64(bytes).replace(/.{76}/g,'$&\r\n'))
 }
 chunks.push('\r\n--'+boundary+'--\r\n')
 return new Blob(chunks,{type:'message/rfc822'})
}
async function coverSheet(file,recipient,number,from,note){
 const pdf=await window.PDFLib.PDFDocument.load(await file.arrayBuffer())
 const c=document.createElement('canvas');c.width=1240;c.height=1754
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#141414'
 ctx.font='bold 72px sans-serif';ctx.fillText('Fax',92,165)
 ctx.font='32px sans-serif';ctx.fillText(new Date().toLocaleDateString(),915,165,230)
 ctx.fillRect(92,220,1056,3)
 const entries=[['To',recipient],['Fax',number],['From',from],['Pages',pdf.getPageCount()+1+' (including cover)']]
 entries.forEach(([label,value],i)=>{
  ctx.font='bold 32px sans-serif';ctx.fillText(label,92,308+i*87)
  ctx.font='32px sans-serif';ctx.fillText(value||'—',340,308+i*87,800)
 })
 ctx.fillRect(92,623,1056,2)
 let line='',y=714
 for(const ch of note+'\n'){
  if(ch==='\n'||ctx.measureText(line+ch).width>1048){
   if(y>1660)throw Error('Shorten the message to fit the cover sheet.')
   ctx.fillText(line,92,y);y+=47;line=''
  }
  if(ch!=='\n')line+=ch
 }
 const png=await pdf.embedPng(c.toDataURL('image/png'))
 const page=pdf.insertPage(0,[595,842])
 page.drawImage(png,{width:595,height:842})
 return new Blob([await pdf.save()],{type:'application/pdf'})
}
const field=(id,label,type='text',limit=80)=>'<label>'+label+'<input name="'+id+'" type="'+type+'" maxlength="'+limit+'"></label>'
export async function openDelivery({id,dialog,file,asPdf,download,name,ic}){
 const fax=id==='fax',sign=id==='request',invite=sign||id==='fill'
 const title={request:'Request an e-signature',fill:'Request fill link',email:'Email document',fax:'Save for fax'}[id]
 const d=dialog('deliveryDesk',title)
 d.innerHTML='<div class="deliveryTitle"><strong>'+title+'</strong><button data-close aria-label="Close">'+ic('close')+'</button></div><div class="deliveryBody"><p role="status">Preparing your copy on this device…</p></div>'
 const panel=d.querySelector('.deliveryBody')
 try{
  const copy=id==='email'?file:await asPdf(file)
  const link=invite?location.origin+'/?tool=pdfedit#pwl='+(sign?'sign':'fill')+'.'+await fingerprint(copy):''
  if(!d.open)return
  const button=(action,label,main=false)=>'<button type="button" data-send="'+action+'" class="'+(main?'deliveryPrimary':'')+'">'+label+'</button>'
  const share=!!navigator.canShare?.({files:[copy]})
  const guide=fax?'Save a PDF, then attach it in your fax app. Confirm the number there before sending.':invite?'Send the PDF and its matching link together. The recipient opens the link, selects the attachment and returns the completed PDF. No upload or tracking.':'Save an email draft with your document attached, or open your mail app and attach the downloaded copy yourself.'
  panel.innerHTML='<p>'+guide+'</p>'+(fax?
   '<label class="addCover"><input type="checkbox" name="cover"> Add a cover page</label><div class="faxFields" hidden>'+field('recipient','Recipient')+field('number','Fax number','tel',36)+field('from','Sender')+'</div>':
   field('to','Recipient email (optional)','email',240)+field('subject','Subject','text',100))+
   '<label class="messageField">Message<textarea rows="3" maxlength="480" name="message"></textarea></label>'+
   '<div class="deliveryButtons">'+(fax?button('fax','Save fax PDF',true):
    button('draft','Save draft with attachment',true)+(invite?button('copy','Copy request link'):'')+button('download',invite?'Save PDF':'Save attachment')+button('mail','Open mail app')+(share?button('share','Share file'):'') )+'</div>'+
   '<output role="status"></output>'
  const input=n=>panel.querySelector('[name="'+n+'"]'),note=panel.querySelector('output')
  if(fax){
   const toggle=input('cover')
   toggle.onchange=()=>{for(const el of panel.querySelectorAll('.faxFields,.messageField'))el.hidden=!toggle.checked}
   toggle.onchange();input('number').required=true
  }else{
   input('subject').value=invite?(sign?'Please sign this PDF':'Please fill out this PDF'):file.name.slice(0,100)
   input('message').value=invite?'Please '+(sign?'sign':'fill out')+' the attached PDF and return a copy to me.':'Please find my document attached.'
   input('to').focus()
  }
  panel.onclick=async e=>{
   const btn=e.target.closest('[data-send]')
   if(!btn||btn.disabled)return
   const action=btn.dataset.send
   btn.disabled=true
   try{
    const message=input('message').value
    if(fax){
     const cover=input('cover').checked
     if(cover&&!input('number').reportValidity())return
     const result=cover?await coverSheet(copy,input('recipient').value,input('number').value,input('from').value,message):copy
     if(d.open){download(result,name+'-fax.pdf',false);note.textContent='PDF prepared. Send it through your fax app.'}
     return
    }
    if(action==='copy'){
     try{await navigator.clipboard.writeText(link);note.textContent='Link copied. Send the matching PDF with it.'}
     catch{
      const box=document.createElement('textarea')
      box.readOnly=true;box.value=link;box.setAttribute('aria-label','Request link')
      note.textContent='Copy this link and send it with the PDF.';note.append(box);box.select()
     }
     return
    }
    if(action==='download'){download(copy,copy.name,false);return}
    const body=message+(invite?'\n\nOpen this link, then choose the attached PDF to '+(sign?'sign':'fill it out')+':\n'+link:'')
    const title=input('subject').value||'Document',to=input('to').value
    if(action==='share'){await navigator.share({files:[copy],title,text:body});note.textContent=invite?'Check that your app included the request link and the PDF.':'';return}
    if(!input('to').reportValidity())return
    if(action==='mail'){
     note.textContent='Attach the saved file in your mail app. If no app opens, use the draft option.'
     location.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(body)
    }else{
     const draft=await mailDraft(copy,to,title,body)
     if(d.open){download(draft,name+'.eml',false);note.textContent='Review and send the .eml in a compatible mail app. Otherwise, save the file and attach it in your mail app.'}
    }
   }catch(err){note.textContent=err.name==='AbortError'?'Sharing cancelled.':err.message}
   finally{btn.disabled=false}
  }
 }catch(err){panel.textContent='Unable to prepare this document. '+err.message}
}

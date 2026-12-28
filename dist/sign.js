export async function picture(file){
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('Choose a PNG, JPEG or WebP.')
 const img=await createImageBitmap(file),c=document.createElement('canvas'),ratio=Math.min(1,1600/Math.max(img.width,img.height))
 c.width=Math.max(1,img.width*ratio);c.height=Math.max(1,img.height*ratio)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c
}
export function signature(place){
 const d=document.createElement('dialog');d.className='signBox'
 const link='https://pdfwithlove.in/dist/sign.html',msg=encodeURIComponent('Create your signature here and return the PNG privately to the requester. '+link)
 d.innerHTML=`<div class="signTitle"><h2>Signature &amp; initials</h2><button type="button" class="dismiss" aria-label="Close signature">×</button></div><select aria-label="Signature method"><option>Type</option><option>Initials</option><option>Draw</option><option>Upload</option><option>Camera</option>${place?'<option>QR code</option><option>Email</option><option>Text message</option>':''}</select>
 <div class="source"></div><canvas width="900" height="300"></canvas><p role="status"></p><div class="row"><button class="soft">Clear</button><button type="button" class="cancelSign">Cancel</button><button class="primary">${place?'Apply':'Save PNG'}</button></div>`
 document.body.append(d);d.showModal()
 const find=q=>d.querySelector(q),c=find('canvas'),g=c.getContext('2d'),method=find('select'),source=find('.source'),status=find('p'),go=find('.primary')
 let stream,down=false,version=0,choice=0,fullName=""
 const stop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null}
 const clear=()=>{g.clearRect(0,0,900,300);go.disabled=true;down=false}
 d.onclose=()=>{stop();d.remove()};find('.dismiss').onclick=find('.cancelSign').onclick=()=>d.close()
 find('.soft').onclick=()=>{clear();if(find('input'))find('input').value='';source.oninput?.()}
 c.onpointerdown=e=>{if(method.value!=='Draw')return;c.setPointerCapture(e.pointerId);down=true;g.beginPath();g.moveTo(e.offsetX*900/c.clientWidth,e.offsetY*300/c.clientHeight)}
 c.onpointermove=e=>{if(!down)return;g.lineWidth=5;g.lineCap='round';g.strokeStyle='#172845';g.lineTo(e.offsetX*900/c.clientWidth,e.offsetY*300/c.clientHeight);g.stroke();go.disabled=false}
 c.onpointerup=c.onpointercancel=()=>down=false
 function fit(img,w,h){clear();const k=Math.min(900/w,300/h);g.drawImage(img,(900-w*k)/2,(300-h*k)/2,w*k,h*k);go.disabled=false}
 method.onchange=async()=>{
  const i=method.selectedIndex,v=++version
  clear();stop();source.innerHTML='';status.textContent='';c.hidden=i>4;go.hidden=find('.soft').hidden=i>4
  if(i<2){
   source.innerHTML='<input placeholder="Full name" maxlength="80" aria-label="Name"><strong>Change style</strong><div class="specimens"></div>'
   const fonts=['InkStyle0','InkStyle1','InkStyle2']
   const input=find('input')
   input.value=fullName
   const samples=fonts.map((font,k)=>{
    const b=document.createElement('button')
    b.type='button';b.style.fontFamily=font+', cursive'
    b.setAttribute('aria-label',['Flowing','Handwritten','Looped'][k])
    b.onclick=()=>{choice=k;source.oninput()}
    find('.specimens').append(b);return b
   })
   source.oninput=()=>{
    clear();fullName=input.value
    let name=fullName.trim()
    if(i)name=name.split(/\s+/).map(w=>Array.from(w)[0]).join('').toUpperCase()
    samples.forEach((b,k)=>{b.textContent=name||(i?'YN':'Your Name');b.setAttribute('aria-pressed',choice===k)})
    if(!name)return
    g.font='142px '+fonts[choice]+', cursive'
    g.fillStyle='#172845';g.textAlign='center';g.textBaseline='middle';g.fillText(name,450,150,835);go.disabled=false
   }
   source.oninput()
   Promise.all(fonts.map(font=>document.fonts.load('32px '+font))).then(()=>{if(version===v&&d.open)source.oninput()}).catch(()=>{status.textContent='Using available device fonts.'})
   return
  }
  source.oninput=null
  if(i===2)status.textContent='Draw with a finger, stylus or mouse.'
  if(i===3||i===4){
   source.innerHTML='<input type="file" accept="image/png,image/jpeg,image/webp" '+(i===4?'capture="environment"':'')+'>'
   find('input').onchange=async e=>{clear();try{const img=await picture(e.target.files[0]);if(v===version)fit(img,img.width,img.height)}catch(err){status.textContent=err.message}}
   if(i===4)try{
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}})
    if(!d.open||v!==version){feed.getTracks().forEach(t=>t.stop());return}
    stream=feed;source.insertAdjacentHTML('beforeend','<video autoplay muted playsinline></video><button class="soft snap">Capture photo</button>')
    const video=find('video');video.srcObject=feed
    find('.snap').onclick=()=>{if(video.videoWidth)fit(video,video.videoWidth,video.videoHeight)}
   }catch{if(v===version)status.textContent='Camera unavailable. Choose a photo instead.'}
  }
  if(i>4){
   source.innerHTML=(i===5?'<img width="180" src="./sign.svg" alt="Scan to open the signature pad">':`<a class="primary" href="${i===6?'mailto:?subject=Signature&body=':'sms:?body='}${msg}">Open ${i===6?'email':'messages'}</a>`)+`<a target="_blank" rel="noopener" href="${link}">Open signature pad ↗</a>`
   status.textContent='Create and save a PNG on the other device. Transfer it privately, then choose Upload here. No automatic syncing. Only share with someone you trust.'
  }
 }
 go.onclick=()=>{
  if(place)place(c)
  else{const a=document.createElement('a');a.href=c.toDataURL();a.download='signature.png';a.click()}
  d.close()
 }
 method.onchange()
}

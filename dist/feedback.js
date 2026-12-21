const supportEmail='pdfwithlove@gmail.com'
const issues='https://github.com/asifakhatun6543-dot/paperdesk/issues/new'
// One rating per tool and browser profile. Public counts never contain messages.
const ratingsOrigin='https://pdfwithlove-ratings.ornatechair4.chatgpt.site'
const ratingKey=id=>'pwl-rating-v1:'+id
const starWords=['','Very poor','Poor','Okay','Good','Excellent']
function readRating(id){
 try{return JSON.parse(localStorage.getItem(ratingKey(id))||'null')}catch{return null}
}
export function countText(n){
 return '('+n.toLocaleString('en-US')+') '+(n===1?'rating':'ratings')
}
async function ratings(id,body){
 const timeout=new AbortController()
 const timer=setTimeout(()=>timeout.abort(),20000)
 const response=await fetch(ratingsOrigin+'/v1/ratings/'+encodeURIComponent(id),{
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:timeout.signal
 }).finally(()=>clearTimeout(timer))
 if(!response.ok)throw Error('Unable to reach ratings.')
 const data=await response.json()
 if(!Number.isSafeInteger(data.count)||data.count<0||body&&!data.saved)throw Error('Invalid response.')
 return data.count
}
export function feedback(tool,esc,id){
 const stars=[1,2,3,4,5].map(n=>`<label style="--order:${n}"><input type="radio" name="stars" value="${n}" aria-label="${n} star${n===1?'':'s'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.27L22 9.3l-5 4.86 1.18 6.87L12 17.8l-6.18 3.23L7 14.16 2 9.3l6.9-1.03Z"/></svg></label>`).join('')
 return `<section class="service" data-service="${esc(id)}">
  <div class="rateLine"><h2>How was ${esc(tool)}?</h2><fieldset aria-label="Rate this tool">${stars}</fieldset>
   <small class="ratingCount" aria-live="polite">Loading ratings…</small></div>
  <form class="rateNote" hidden autocomplete="off"><strong role="status"></strong><label>Leave a message <small>(optional)</small><textarea maxlength="400" rows="3" placeholder="What worked well? What could we improve?"></textarea></label>
   <small>Only the count is public. Keep personal details out of your comment.</small>
   <div class="rateSend"><button type="button" class="secondary" data-cancel>Cancel</button><button type="submit" class="primary">Submit</button></div>
   <p class="rateError" role="alert"></p>
  </form>
  <div class="askLine"><span>Need any more help?</span> <a href="/contact-us/?from=${encodeURIComponent(id)}">Contact us →</a></div>
 </section>`
}
let toastTimer
function thankYou(){
 let toast=document.getElementById('ratingToast')
 if(!toast){
  toast=document.createElement('div')
  toast.id='ratingToast'
  toast.setAttribute('role','status')
  document.body.append(toast)
 }
 clearTimeout(toastTimer)
 toast.hidden=false
 toast.textContent='✓  Thank you! Your rating was submitted.'
 toastTimer=setTimeout(()=>toast.hidden=true,3800)
}
export function mountRating(root){
 const box=root.querySelector('[data-service]')
 if(!box||box.dataset.bound)return
 box.dataset.bound='true'
 const id=box.dataset.service,form=box.querySelector('form'),fieldset=box.querySelector('fieldset')
 const message=form.querySelector('textarea'),counter=box.querySelector('.ratingCount')
 const error=form.querySelector('.rateError'),cancel=form.querySelector('[data-cancel]'),send=form.querySelector('[type=submit]')
 let submitted=false
 ratings(id).then(n=>{if(!submitted)counter.textContent=countText(n)}).catch(()=>{if(!submitted)counter.textContent='Rating count unavailable'})
 function close(){
  form.reset()
  form.hidden=true
  error.textContent=''
  fieldset.querySelectorAll('label').forEach(label=>label.classList.remove('lit'))
  const selected=fieldset.querySelector('input:checked')
  if(selected){selected.checked=false;selected.focus({preventScroll:true})}
 }
 cancel.onclick=close
 form.onkeydown=e=>{if(e.key==='Escape'&&!cancel.disabled){e.preventDefault();close()}}
 fieldset.onchange=e=>{
  const n=Number(e.target.value)
  fieldset.querySelectorAll('label').forEach((el,i)=>el.classList.toggle('lit',i<n))
  form.hidden=false
  form.querySelector('strong').textContent=starWords[n]+' · '+n+' / 5'
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const stars=Number(fieldset.querySelector('input:checked')?.value)
  if(!starWords[stars]||send.disabled)return
  fieldset.disabled=send.disabled=cancel.disabled=message.disabled=true
  send.textContent='Saving…'
  error.textContent=''
  try{
   const voter=readRating(id)?.voter||crypto.randomUUID()
   localStorage.setItem(ratingKey(id),JSON.stringify({voter}))
   const count=await ratings(id,{stars,voter,message:message.value.trim()})
   submitted=true
   counter.textContent=countText(count)
   fieldset.disabled=false
   close()
   thankYou()
  }catch{
   error.textContent='Could not save your rating. Check your connection and browser storage, then try again.'
  }finally{
   fieldset.disabled=send.disabled=cancel.disabled=message.disabled=false
   send.textContent='Submit'
  }
 }
}


// Contact requests remain a separate email draft.
export function supportDraft({subject,tool,name,email,message},privateCopy=false){
 const title=subject+(tool?' · '+tool:'')
 const body=message.trim()
 const report=[title,name.trim(),email.trim(),body].filter(Boolean).join('\n\n')
 if(privateCopy)return report
 if(supportEmail)return 'mailto:'+supportEmail+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(report)
 return issues+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body)
}
export function contactPanel(){
 const req=supportEmail?' required':''
 return `<section id="contact" aria-labelledby="contactHeading" tabindex="-1">
  <div class="contactIntro">
   <span class="contactEyebrow"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a8 8 0 0 1-8 8H5l1-3a8 8 0 1 1 15-5Z"/><path d="M9 10h8m-8 4h5"/></svg>PDFWITHLOVE SUPPORT</span>
   <h2 id="contactHeading">Contact us</h2>
   <p>Need help with a file or found a bug? Tell us which tool you used and what happened.</p>
   ${supportEmail?'<a class="mailAddress" href="mailto:'+supportEmail+'">'+supportEmail+'</a>':''}
   <button type="button" class="bugShortcut">Report a bug <span aria-hidden="true">↗</span></button>
  </div>
  <form class="contactCard" autocomplete="off">
   <div class="formProgress"><span>Step 1 of 2</span><i></i><i></i></div>
   <fieldset>
    <legend>Contact details</legend>
    <div class="contactPair"><label>Your name${req?' *':''}<input type="text" name="name" maxlength="70" placeholder="Your name"${req}></label>
    <label>Your email${req?' *':''}<input type="email" name="email" maxlength="120" placeholder="Your email"${req}></label></div>
    ${req?'':'<small>Name and email are optional and only appear in your downloaded copy.</small>'}
    <label>Subject *<select name="subject" required><option value="">Choose a subject…</option><option value="Report a bug">Report a bug</option><option>Help with a tool</option><option>Suggest a feature</option><option>General question</option></select></label>
    <div class="contactActions"><button class="primary" type="submit">Next step →</button></div>
   </fieldset>
   <fieldset hidden disabled>
    <legend>Message</legend>
    <label>Tool<select name="tool"><option value="">General / other</option></select></label>
    <label>Message *<textarea name="message" required maxlength="750" rows="5" placeholder="What did you try? What happened instead?"></textarea></label>
    <small>${supportEmail?'Review your message in your email app before sending.':'GitHub issues are public. Sign in to GitHub to post after reviewing your draft.'} Leave out private details and document contents.</small>
    <div class="contactActions"><button type="button" class="contactBack">← Back</button><button type="button" class="saveReport">Save copy</button><button type="submit" class="primary">${supportEmail?'Open email draft':'Review on GitHub'} ↗</button></div>
    <p role="status"></p>
   </fieldset>
  </form>
 </section>`
}
export function mountContact(form,tools,from){
 const [one,two]=form.querySelectorAll('fieldset'),fields=form.elements,progress=form.querySelector('.formProgress')
 for(const t of tools)fields.tool.add(new Option(t.title,t.title,false,t.id===from))
 function step(second){
  one.hidden=one.disabled=second
  two.hidden=two.disabled=!second
  progress.classList.toggle('second',second)
  progress.firstElementChild.textContent=second?'Step 2 of 2':'Step 1 of 2'
  ;(second?fields.message:fields.subject).focus()
 }
 form.parentNode.querySelector('.bugShortcut').onclick=()=>{fields.subject.value='Report a bug';step(false)}
 form.querySelector('.contactBack').onclick=()=>step(false)
 const data=()=>Object.fromEntries(['subject','tool','name','email','message'].map(key=>[key,fields.namedItem(key).value]))
 fields.message.oninput=()=>fields.message.setCustomValidity(fields.message.value.trim()?'':'Enter your message.')
 form.querySelector('.saveReport').onclick=()=>{
  if(!form.reportValidity())return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([supportDraft(data(),true)],{type:'text/plain'}))
  link.download='PDFWITHLOVE-support.txt';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(!one.hidden)return step(true)
  const draft=supportDraft(data())
  if(supportEmail)location.href=draft
  else window.open(draft,'_blank','noopener,noreferrer')
  form.querySelector('[role=status]').textContent=supportEmail?'Press Send in your email app. If it did not open, save a copy and email it to '+supportEmail+'.':'Review your draft on GitHub before posting.'
 }
}

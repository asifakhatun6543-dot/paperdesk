// This static site never posts a message on a visitor's behalf.
const supportEmail='pdfwithlove@gmail.com'
const issues='https://github.com/asifakhatun6543-dot/paperdesk/issues/new'
export function contactUrl(tool,rating,message=''){
 const subject=(rating?'Feedback':'Help')+' · '+tool
 const body=(rating?'Rating '+rating+'/5\n\n':'')+message.trim()
 return supportEmail?'mailto:'+supportEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
  :issues+'?title='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
export function feedback(tool,esc,id){
 const stars=[1,2,3,4,5].map(n=>`<label style="--order:${n}"><input type="radio" name="stars" value="${n}" aria-label="${n} star${n===1?'':'s'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.27L22 9.3l-5 4.86 1.18 6.87L12 17.8l-6.18 3.23L7 14.16 2 9.3l6.9-1.03Z"/></svg></label>`).join('')
 return `<section class="service" data-service="${esc(tool)}">
  <div class="rateLine"><h2>How was ${esc(tool)}?</h2><fieldset aria-label="Rate this tool">${stars}</fieldset></div>
  <div class="rateNote" hidden><strong role="status"></strong><label>Leave a message <small>(optional)</small><textarea maxlength="400" rows="3" placeholder="What worked well? What could we improve?"></textarea></label>
  <div class="rateSend"><small>${supportEmail?'Review and send from your email app.':'Opens a public GitHub issue draft. Review before posting.'} Leave out personal information.</small><a class="primary" target="_blank" rel="noopener noreferrer">${supportEmail?'Open email draft':'Review on GitHub'} ↗</a></div></div>
  <div class="askLine"><span>Need any more help?</span> <a href="/contact-us/?from=${encodeURIComponent(id)}">Contact us →</a></div>
 </section>`
}
function update(e){
 const box=e.target.closest?.('[data-service]')
 if(!box)return
 const chosen=box.querySelector('input:checked')
 if(!chosen)return
 const value=Number(chosen.value),panel=box.querySelector('.rateNote')
 if(e.target===chosen){
  box.querySelectorAll('label:has(input)').forEach((label,i)=>label.classList.toggle('lit',i<value))
  panel.hidden=false
  panel.querySelector('strong').textContent=['','Very poor','Poor','Okay','Good','Excellent'][value]+' · '+value+' / 5'
 }
 panel.querySelector('a').href=contactUrl(box.dataset.service,value,panel.querySelector('textarea').value)
}
if(typeof document!=='undefined'){
 document.addEventListener('change',update)
 document.addEventListener('input',update)
}

// With no private mailbox configured, personal details only go into a
// visitor's downloaded copy. Never include them in a public issue URL.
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

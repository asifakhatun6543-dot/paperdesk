// This static site never posts a message on a visitor's behalf.
const supportEmail=''
const issues='https://github.com/asifakhatun6543-dot/paperdesk/issues/new'
export function contactUrl(tool,rating,message=''){
 const subject=(rating?'Feedback':'Help')+' · '+tool
 const body=(rating?'Rating '+rating+'/5\n\n':'')+message.trim()
 return supportEmail?'mailto:'+supportEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
  :issues+'?title='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
export function feedback(tool,esc){
 const stars=[1,2,3,4,5].map(n=>`<label style="--order:${n}"><input type="radio" name="stars" value="${n}" aria-label="${n} star${n===1?'':'s'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.27L22 9.3l-5 4.86 1.18 6.87L12 17.8l-6.18 3.23L7 14.16 2 9.3l6.9-1.03Z"/></svg></label>`).join('')
 return `<section class="service" data-service="${esc(tool)}">
  <div class="rateLine"><h2>How was ${esc(tool)}?</h2><fieldset aria-label="Rate this tool">${stars}</fieldset></div>
  <div class="rateNote" hidden><strong role="status"></strong><label>Leave a message <small>(optional)</small><textarea maxlength="400" rows="3" placeholder="What worked well? What could we improve?"></textarea></label>
  <div class="rateSend"><small>${supportEmail?'Review and send from your email app.':'Opens a public GitHub issue draft. Review before posting.'} Leave out personal information.</small><a class="primary" target="_blank" rel="noopener noreferrer">${supportEmail?'Open email draft':'Review on GitHub'} ↗</a></div></div>
  <div class="askLine"><span>Need any more help?</span> <a target="_blank" rel="noopener noreferrer" href="${esc(contactUrl(tool,0))}">Contact us ↗</a></div>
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

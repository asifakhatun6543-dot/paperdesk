import {mountRating} from './feedback.js?v=77aded76edc5'
import {navigation,guide,badge} from './guide.js?v=52d6586a9a91'
import {ic} from './icons.js?v=53459fc17849'
import {translateUI} from './language.js?v=8ec89f12082b'
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const theme=document.getElementById('theme')
function paint(){
 const dark=document.documentElement.dataset.theme==='dark'
 theme.innerHTML=ic(dark?'sun':'moon',18)
 theme.setAttribute('aria-label',dark?'Light mode':'Dark mode')
}
theme.onclick=()=>{
 const mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
 document.documentElement.dataset.theme=mode
 try{localStorage.paperdeskTheme=mode}catch{}
 paint()
}
paint()
const directory=document.querySelector('.directory')
if(directory){
 const filters=directory.querySelectorAll('[data-filter]')
 const sections=directory.querySelectorAll('.shelf')
 function filter(){
  const chosen=[...filters].find(b=>b.hash===location.hash)||filters[0]
  for(const b of filters)b.setAttribute('aria-current',b===chosen?'true':'false')
  for(const s of sections)s.hidden=!!chosen.dataset.filter&&s.dataset.group!==chosen.dataset.filter
 }
 filter()
 window.addEventListener('hashchange',filter)
}
async function load(){
 const {tools,groups}=await (await fetch(new URL('./catalog.json?v=c5c822c8009d',import.meta.url))).json()
 const byId=new Map(tools.map(t=>[t.id,t]))
 navigation(tools,tools.filter(t=>t.editor).map(t=>t.id),groups,html)
 document.querySelector('header').addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b?.dataset.open)location.href='/?tool='+b.dataset.open
  if(b?.dataset.nav)location.href=b.dataset.nav==='Home'?'/':'/?view='+b.dataset.nav
 })
 for(const el of document.querySelectorAll('[data-icon]')){
  const t=byId.get(el.dataset.icon)
  if(t)el.innerHTML=badge(t,groups)
 }
 const source=byId.get(new URLSearchParams(location.search).get('from'))
 const mail=document.querySelector('.infoPage .mailLink')
 if(mail&&source)mail.href+='?subject='+encodeURIComponent('Help with '+source.title)
 const single=byId.get(document.querySelector('main').dataset.tool)
 if(single)document.getElementById('instructions').innerHTML=guide(single,tools,html,true)
 if(single)mountRating(document)
 translateUI()
}
load().catch(()=>document.documentElement.classList.add('basic')).finally(()=>document.documentElement.classList.remove('pwlLoading'))

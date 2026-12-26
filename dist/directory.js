import {mountRating} from './feedback.js?v=4fa442d87fc5'
import {navigation,guide,badge} from './guide.js?v=f58db7998e34'
import {ic} from './icons.js?v=3477749c31db'
import {translateUI} from './language.js?v=2070120c9ff1'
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
 const input=directory.querySelector('#findTool')
 const shelves=[...sections].map(node=>{
  const category=node.querySelector('h2').firstChild.textContent
  const cards=[...node.querySelectorAll('.shelfGrid a')].map(card=>({
   card,terms:[category,card.querySelector('[data-icon]').dataset.icon,card.querySelector('strong').textContent,card.querySelector('small').textContent].join(' ').toLowerCase().replaceAll('-',' ')
  }))
  return {node,cards}
 })
 function filter(){
  const chosen=[...filters].find(b=>b.hash===location.hash)||filters[0]
  const words=input.value.toLowerCase().split(/[\s-]+/).filter(Boolean)
  let total=0
  for(const b of filters)b.setAttribute('aria-current',b===chosen?'true':'false')
  for(const {node,cards} of shelves){
   let count=0
   for(const {card,terms} of cards){
    card.hidden=!words.every(word=>terms.includes(word))
    if(!card.hidden)count++
   }
   node.hidden=!count||!!chosen.dataset.filter&&node.dataset.group!==chosen.dataset.filter
   if(!node.hidden)total+=count
   node.querySelector('h2 small').textContent=count
  }
  directory.querySelector('#findCount').textContent=total?total+(total===1?' result':' results'):'No matches. Try another category or search.'
 }
 input.parentElement.hidden=false
 input.addEventListener('input',filter)
 filter()
 window.addEventListener('hashchange',filter)
}
async function load(){
 const {tools,groups}=await (await fetch(new URL('./catalog.json?v=cdbc9c10b63a',import.meta.url))).json()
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

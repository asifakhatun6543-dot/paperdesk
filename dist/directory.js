import {mountRating} from './feedback.js?v=05b496a451d2'
import {paintNearby,navigation,guide,badge} from './guide.js?v=75332e67dbbb'
import {ic} from './icons.js?v=d849c3d88771'
import {translateUI} from './language.js?v=d861a6e2d62c'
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
  const category=node.querySelector('h2 a').textContent
  const cards=[...node.querySelectorAll('.shelfGrid a')].map(card=>({
   card,terms:[category,card.dataset.search,card.querySelector('[data-icon]').dataset.icon,card.querySelector('strong').textContent,card.querySelector('small').textContent].join(' ').toLowerCase().replaceAll('-',' ')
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
    const hide=!words.every(word=>terms.includes(word))
    if(card.hidden!==hide)card.hidden=hide
    if(!card.hidden)count++
   }
   node.hidden=!count||!!chosen.dataset.filter&&node.dataset.group!==chosen.dataset.filter
   if(!node.hidden)total+=count
   node.querySelector('h2 small').textContent=count
  }
  directory.querySelector('#findCount').textContent=total?total+(total===1?' result':' results'):'No matches. Try another category or search.'
 }
 // Keep the controls in view on filter clicks. Fragment links still work without JS.
 for(const button of filters)button.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  if(location.hash!==button.hash)history.pushState(null,'',button.hash)
  filter()
 })
 input.parentElement.hidden=false
 input.addEventListener('input',filter)
 filter()
 window.addEventListener('hashchange',filter)
}
async function load(){
 const {tools,groups}=await (await fetch(new URL('./catalog.json?v=f3289c4fcfc3',import.meta.url))).json()
 const byId=new Map(tools.map(t=>[t.id,t]))
 navigation(tools,tools.filter(t=>t.editor).map(t=>t.id),groups,html)
 document.querySelector('header').addEventListener('click',e=>{
  const b=e.target.closest('button,a[data-open]')
  if(b?.tagName==='A'){
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return
   e.preventDefault()
  }
  if(b?.dataset.open)location.href='/?tool='+b.dataset.open
  if(b?.dataset.nav)location.href=b.dataset.nav==='Home'?'/':'/?view='+b.dataset.nav
 })
 paintNearby(document.querySelectorAll('[data-icon]'),el=>{
  const t=byId.get(el.dataset.icon)
  if(t)el.innerHTML=badge(t,groups)
 })
 const source=byId.get(new URLSearchParams(location.search).get('from'))
 const mail=document.querySelector('.infoPage .mailLink')
 if(mail&&source)mail.href+='?subject='+encodeURIComponent('Help with '+source.title)
 const single=byId.get(document.querySelector('main').dataset.tool)
 if(single)document.getElementById('instructions').innerHTML=guide(single,tools,html,true)
 if(single)mountRating(document)
 translateUI()
}
load().catch(()=>document.documentElement.classList.add('basic')).finally(()=>document.documentElement.classList.remove('pwlLoading'))

const input=document.getElementById('guideSearch')
if(input){
 const cards=[...document.querySelectorAll('.guideGrid section')].map(section=>({
  section,entries:[...section.querySelectorAll('details')].map(node=>({
   node,text:(section.querySelector('h2').textContent+' '+node.textContent).toLowerCase()
  }))
 }))
 const bar=document.querySelector('.guideStatus')
 const example=document.querySelector('.rwBody')
 const topics=document.querySelector('.guideTopics')
 function filter(){
  const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  let total=0
  for(const {section,entries} of cards){
   let count=0
   for(const {node,text} of entries){
    node.hidden=!words.every(word=>text.includes(word))
    if(!node.hidden)count++
   }
   section.hidden=count===0
   total+=count
  }
  bar.hidden=!words.length
  topics.hidden=!!words.length
  example.hidden=!!words.length
  bar.querySelector('span').textContent=total?total+(total===1?' guide found':' guides found'):'No matches. Try a shorter search.'
 }
 input.parentElement.hidden=false
 input.addEventListener('input',filter)
 bar.querySelector('button').onclick=()=>{input.value='';filter();input.focus()}
 filter()
}
const filters=document.querySelector('.topicFilters')
if(filters){
 filters.hidden=false
 filters.onclick=e=>{
  const chosen=e.target.closest('[data-choice]')
  if(!chosen)return
  const kind=chosen.dataset.choice
  for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===chosen))
  for(const row of document.querySelectorAll('[data-kind]'))row.hidden=kind!=='All'&&row.dataset.kind!==kind
 }
}

const walk=document.querySelector('.resourceWalk')
if(walk){
 const steps=[...walk.querySelectorAll('[data-step]')]
 const frames=walk.querySelectorAll('[data-frame]')
 const toggle=walk.querySelector('.rwAuto')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let active=0,playing=!motion.matches,visible=false,timer
 function select(i){
  active=i
  steps.forEach((button,j)=>{
   button.setAttribute('aria-pressed',i===j)
   button.parentElement.classList.toggle('rwDone',j<i)
   frames[j].style.display=i===j?'':'none'
  })
 }
 function schedule(){
  clearTimeout(timer)
  toggle.setAttribute('aria-label',playing?'Pause animation':'Play animation')
  if(playing&&visible&&!document.hidden)timer=setTimeout(()=>{
   select((active+1)%steps.length)
   schedule()
  },5000)
 }
 steps.forEach((button,i)=>button.onclick=()=>{playing=false;select(i);schedule()})
 toggle.onclick=()=>{playing=!playing;schedule()}
 motion.addEventListener('change',()=>{if(motion.matches){playing=false;schedule()}})
 document.addEventListener('visibilitychange',schedule)
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:.22})
  observer.observe(walk.querySelector('.rwArt'))
 }else visible=true
 toggle.hidden=false
 select(0)
 schedule()
}

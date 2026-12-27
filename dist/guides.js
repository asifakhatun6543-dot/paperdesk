const input=document.getElementById('guideSearch')
if(input){
 const cards=[...document.querySelectorAll('.guideGrid section')].map(section=>({
  section,entries:[...section.querySelectorAll('details')].map(node=>({
   node,text:(section.querySelector('h2').textContent+' '+node.textContent).toLowerCase()
  }))
 }))
 const bar=document.querySelector('.guideStatus')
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

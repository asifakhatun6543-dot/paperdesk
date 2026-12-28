// Each selected file owns one review. Ignore late results after replacement.
export function reviewPDF(t,work,reset){
 const el=id=>document.getElementById(id)
 const panel=document.createElement('section'),visual=t.pdfKit==='visual'
 panel.className='pdfReview'
 panel.innerHTML='<h3>'+(visual?'Page preview':'Review before export')+'</h3>'+
  (visual?'<div class="row"><button class="soft" type="button" data-prev aria-label="Previous page">←</button><span></span><button class="soft" type="button" data-next aria-label="Next page">→</button><label><input type="checkbox"> Original</label></div>':'')+
  '<p role="status" class="hint"></p><div data-preview></div>'
 el('filelist').append(panel)
 const get=s=>panel.querySelector(s),status=get('p'),view=get('[data-preview]')
 let index=0,generation=0,timer,edited=false
 const regenerate=document.createElement('button')
 regenerate.type='button';regenerate.className='soft';regenerate.hidden=true
 regenerate.textContent='Replace edits with new preview'
 regenerate.onclick=()=>refresh()
 panel.append(regenerate)
 function outputLabel(){
  if(t.id==='pdf-email-extractor')el('run').textContent='Create '+el('f-format').value
 }
 outputLabel()
 function refresh(delay=0){
  clearTimeout(timer)
  const request=++generation
  if(!visual)el('run').disabled=true
  status.textContent=visual?'Preparing preview…':'Reading text…'
  // Retain the previous canvas while adjusting a slider to avoid scroll jumps.
  if(!visual)view.replaceChildren()
  edited=false;regenerate.hidden=true
  timer=setTimeout(async()=>{
   if(!panel.isConnected)return
   const options=Object.fromEntries(t.fields.map(f=>[f.name,el('f-'+f.name).value]))
   try{
    const result=await work('review',{...options,previewPage:index,original:get('input')?.checked})
    if(request!==generation||!panel.isConnected)return
    if(visual){
     get('span').textContent=(index+1)+' / '+result.count
     get('[data-prev]').disabled=!index
     get('[data-next]').disabled=index>=result.count-1
     result.canvas.setAttribute('aria-label','PDF page '+(index+1))
     view.replaceChildren(result.canvas)
     status.textContent=!result.included?'This page is outside the selected range.':options.original?'Original page':'With current settings'
    }else{
     status.textContent=result.note
     const area=document.createElement('textarea')
     area.id='reviewText';area.rows=10;area.spellcheck=false
     area.setAttribute('aria-label',t.out==='srt'?'Edit subtitle cues':'Edit email addresses')
     area.value=result.text;area.oninput=()=>{edited=true;reset()}
     view.append(area);el('run').disabled=false
    }
   }catch(e){
    if(panel.isConnected&&request===generation){
     view.replaceChildren();status.textContent=e.message
     if(visual)get('[data-prev]').disabled=index===0
    }
   }
  },delay)
 }
 if(visual){
  get('[data-prev]').disabled=get('[data-next]').disabled=true
  for(const [selector,step] of [['[data-prev]',-1],['[data-next]',1]]){
   get(selector).onclick=()=>{
    index+=step
    get('[data-prev]').disabled=get('[data-next]').disabled=true
    refresh()
   }
  }
  get('input').onchange=()=>refresh()
 }
 el('form').oninput=e=>{
  reset()
  if(e.target.id==='f-format')outputLabel()
  else if(panel.isConnected&&edited){
   status.textContent='Settings changed. Export your edited text or regenerate it with the new settings.'
   regenerate.hidden=false
  }else if(panel.isConnected)refresh(300)
 }
 refresh()
}

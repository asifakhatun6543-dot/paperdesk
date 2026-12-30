// The controls live outside the zoomed page. The frame stays in document units.
const paths={
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 delete:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 settings:'M12 5v.1m0 6.9v.1m0 6.9v.1',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 duplicate:'M8 8h12v13H8zM4 16H3V3h12v1',
 left:'M3 4v6h6M3 10a9 9 0 1 1 2 9',
 right:'M21 4v6h-6m6 0a9 9 0 1 0-2 9'
}
const icon=id=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(id==='settings'?4:1.9)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'
const button=(key,title,label='')=>'<button type="button" data-format="'+key+'" title="'+title+'" aria-label="'+title+'">'+(paths[key]?icon(key):'')+label+'</button>'
export const moreTextTools=()=>'<div class="moreText">'+button('link','Hyperlink','Hyperlink')+button('duplicate','Duplicate','Duplicate')+button('left','Rotate left 15°','15° left')+button('right','Rotate right 15°','15° right')+'</div>'
export function safeURL(value){
 try{
  const url=new URL(value.trim())
  if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href
 }catch{}
 return ''
}
export function hyperlink(root,current,save){
 const d=document.createElement('dialog')
 d.className='linkEditor'
 d.setAttribute('aria-labelledby','editLinkTitle')
 d.innerHTML='<form><div class="linkTitle">'+icon('link')+'<strong id="editLinkTitle">Hyperlink</strong><button type="button" aria-label="Close">×</button></div><div class="linkBody"><label for="textURL">Web address</label><div class="linkLine"><input id="textURL" type="url" required placeholder="https://example.com" autocomplete="off"><button type="button" data-test>Test ↗</button></div><small>Use an http:// or https:// link.</small></div><div class="linkActions"><button type="button" data-remove>Remove</button><button type="button" data-cancel>Cancel</button><button type="submit">Save</button></div></form>'
 root.append(d)
 const input=d.querySelector('input'),remove=d.querySelector('[data-remove]')
 input.value=current||'';remove.disabled=!current
 d.onclose=()=>d.remove()
 d.querySelector('[data-cancel]').onclick=d.querySelector('.linkTitle button').onclick=()=>d.close()
 const done=url=>{d.close();save(url)}
 remove.onclick=()=>done('')
 input.oninput=()=>input.setCustomValidity('')
 function url(){
  const value=safeURL(input.value)
  if(!value){input.setCustomValidity('Use an http:// or https:// address.');input.reportValidity()}
  return value
 }
 d.querySelector('[data-test]').onclick=()=>{const value=url();if(value)window.open(value,'_blank','noopener,noreferrer')}
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const value=url();if(value)done(value)}
 d.showModal();input.focus()
}
export function localSpinner(target){
 if(!target)return ()=>{}
 document.querySelector('.textBusy')?.remove()
 const ring=document.createElement('i')
 ring.className='textBusy';ring.setAttribute('role','status');ring.ariaLabel='Preparing text'
 for(let i=0;i<10;i++){
  const dot=document.createElement('span')
  dot.style.setProperty('--dot',i)
  ring.append(dot)
 }
 const b=target.getBoundingClientRect()
 // Use a viewport layer, including when the page is turned.
 document.body.append(ring)
 Object.assign(ring.style,{left:(b.left+b.width/2)+'px',top:(b.top+b.height/2)+'px'})
 // A layout or toolbar scroll should not dismiss the indicator. Start
 // counting visible time at the first frame, not before synchronous work.
 const surface=target.closest('#surface')
 const events=new AbortController()
 function hide(){events.abort();ring.remove()}
 surface?.addEventListener('scroll',hide,{signal:events.signal})
 document.addEventListener('beforeinput',hide,{signal:events.signal,once:true})
 const painted=new Promise(resolve=>requestAnimationFrame(resolve))
 return ()=>painted.then(start=>setTimeout(hide,Math.max(0,560-(performance.now()-start))))
}
export function formatBar({root,faces,esc,signal,run,drag}){
 const bar=document.createElement('div')
 bar.className='textBar';bar.hidden=true;bar.setAttribute('role','toolbar');bar.ariaLabel='Text formatting'
 const choice=(name,title)=>'<label class="barChoice"><span></span><select data-value="'+name+'" aria-label="'+title+'"></select></label>'
 const styles=['Regular','Bold','Italic','Bold italic'],weights=['00','10','01','11']
 bar.innerHTML=[button('move','Move'),button('ok','Apply text','OK'),choice('font','Font'),choice('size','Size'),
  '<button type="button" class="weightChoice" aria-haspopup="true" aria-expanded="false" aria-label="Text style" title="Text style"><b>B</b></button>',
  '<label class="inkChoice" title="Text color"><strong>A</strong><input type="color" aria-label="Text color" data-value="color"></label>',
  button('delete','Delete text'),button('settings','Text settings')].join('<i aria-hidden="true"></i>')
 const field=id=>bar.querySelector('[data-value="'+id+'"]')
 const toggle=bar.querySelector('.weightChoice'),menu=document.createElement('div')
 menu.className='styleFlyout';menu.hidden=true;menu.role='group';menu.ariaLabel='Text style'
 menu.innerHTML=styles.map((name,i)=>'<button type="button" data-weight="'+weights[i]+'">'+name+'</button>').join('')
 const close=()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false')}
 function placeMenu(){
  const b=toggle.getBoundingClientRect(),v=window.visualViewport,max=(v?.height||innerHeight)+(v?.offsetTop||0)
  menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,b.left-12))+'px'
  menu.style.top=(b.bottom+menu.offsetHeight+6<=max?b.bottom+6:Math.max(5,b.top-menu.offsetHeight-6))+'px'
 }
 toggle.onclick=()=>{
  if(!menu.hidden)return close()
  root.append(menu);menu.hidden=false;toggle.setAttribute('aria-expanded','true');placeMenu()
  menu.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 menu.onclick=e=>{
  const option=e.target.closest('[data-weight]')
  if(option){close();run('weight',option.dataset.weight)}
 }
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))close()},{capture:true,signal})
 document.addEventListener('keydown',e=>{
  if(menu.hidden)return
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();toggle.focus()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   const buttons=[...menu.children],i=buttons.indexOf(document.activeElement)
   buttons[(i+(e.key==='ArrowDown'?1:3))%4].focus()
  }
 },{capture:true,signal})
 let anchor,frame
 function position(){
  frame=0
  if(!anchor?.isConnected){bar.hidden=true;close();return}
  const b=anchor.getBoundingClientRect(),s=root.querySelector('#surface').getBoundingClientRect()
  const v=window.visualViewport,top=Math.max(s.top+34,v?.offsetTop||0),bottom=Math.min(s.bottom,(v?.height||innerHeight)+(v?.offsetTop||0))
  bar.hidden=b.bottom<top||b.top>bottom||b.right<s.left||b.left>s.right
  if(bar.hidden)return close()
  const w=bar.offsetWidth,h=bar.offsetHeight
  bar.style.left=Math.max(5,Math.min(innerWidth-w-5,Math.max(s.left+3,Math.min(s.right-w-3,b.left+b.width/2-w/2))))+'px'
  // Keep neighbouring fields accessible when moving through a selection.
  const group=anchor.parentElement.querySelector('.editingArea')?.getBoundingClientRect()
  const above=Math.min(b.top,group?.top??b.top)-h-11
  const below=Math.max(b.bottom,group?.bottom??b.bottom)+11
  const y=above>=top?above:below+h<=bottom?below:b.top-h-11>=top?b.top-h-11:b.bottom+11
  bar.style.top=Math.max(top+2,Math.min(bottom-h-3,y))+'px'
 }
 function schedule(){if(anchor&&!frame)frame=requestAnimationFrame(()=>{position();if(!menu.hidden)placeMenu()})}
 for(const el of [window,window.visualViewport].filter(Boolean)){
  for(const name of ['scroll','resize'])el.addEventListener(name,schedule,{signal,passive:true,capture:true})
 }
 bar.onclick=e=>{const k=e.target.closest('button')?.dataset.format;if(k&&k!=='move')run(k)}
 bar.onpointerdown=e=>{const b=e.target.closest('button');if(b)e.preventDefault();if(b?.dataset.format==='move')drag(e,'move')}
 bar.onchange=e=>run(e.target.dataset.value,e.target.value)
 field('color').oninput=bar.onchange
 function sync(style){
  const options=(name,list,val)=>{
   const el=field(name)
   if(el.value===String(val))return
   if(![...el.options].some(o=>o.value===String(val)))el.innerHTML=list.map(s=>'<option>'+esc(String(s))+'</option>').join('')
   el.value=val
  }
  options('font',[...new Set([style.font,...faces])],style.font)
  const n=Number((+style.size).toFixed(2))
  options('size',[...new Set([n,6,7,8,9,10,11,12,13,14,15,16,18,20,22,24,26,28,32,36,40,44,48,56,64,72,96])].sort((a,b)=>a-b),n)
  for(const key of ['font','size'])field(key).previousElementSibling.textContent=field(key).value
  const active=(style.bold?'1':'0')+(style.italic?'1':'0')
  for(const option of menu.children)option.setAttribute('aria-pressed',option.dataset.weight===active)
  toggle.style.fontStyle=style.italic?'italic':'normal'
  bar.style.setProperty('--text-ink',style.color)
  bar.querySelector('b').classList.toggle('isBold',!!style.bold)
  field('color').value=style.color
 }
 return {sync,schedule,hide(){anchor=null;bar.hidden=true;close()},show(ring,style){
  if(!bar.isConnected)root.append(bar)
  anchor=ring;sync(style);position()
 }}
}

// The controls live outside the zoomed page. The frame stays in document units.
const paths={
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 delete:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 settings:'M5 12h.1m6.9 0h.1m6.9 0h.1',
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
 d.className='editLink'
 d.innerHTML='<form><header><strong>Hyperlink</strong><button type="button" aria-label="Close">×</button></header><label for="textURL">Please enter URL</label><div><input id="textURL" type="url" required placeholder="https://example.com" autocomplete="off"><button type="button" data-test>Test</button></div><footer><button type="button" data-remove>Remove</button><button type="submit">Save</button></footer></form>'
 root.append(d)
 const input=d.querySelector('input'),remove=d.querySelector('[data-remove]')
 input.value=current||'';remove.disabled=!current
 d.onclose=()=>d.remove()
 d.querySelector('header button').onclick=()=>d.close()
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
 const b=target.getBoundingClientRect()
 // Use a viewport layer, including when the page is turned.
 document.body.append(ring)
 Object.assign(ring.style,{left:(b.left+b.width/2)+'px',top:(b.top+b.height/2)+'px'})
 const start=performance.now()
 const hide=()=>ring.remove()
 addEventListener('scroll',hide,{once:true,capture:true})
 return ()=>{setTimeout(()=>{removeEventListener('scroll',hide,true);hide()},Math.max(0,260-(performance.now()-start)))}
}
export function formatBar({root,faces,esc,signal,run,drag}){
 const bar=document.createElement('div')
 bar.className='textBar';bar.hidden=true;bar.setAttribute('role','toolbar');bar.ariaLabel='Text formatting'
 bar.innerHTML=button('move','Move')+button('ok','Apply text','OK')+
  '<select aria-label="Font" data-value="font"></select><select aria-label="Size" data-value="size"></select>'+
  '<label class="weightChoice"><b>B</b><select aria-label="Text style" data-value="weight"><option value="00">Regular</option><option value="10">Bold</option><option value="01">Italic</option><option value="11">Bold italic</option></select></label>'+
  '<label class="inkChoice"><input type="color" aria-label="Text color" data-value="color"></label>'+
  button('delete','Delete text')+button('settings','Text settings')
 const field=id=>bar.querySelector('[data-value="'+id+'"]')
 let anchor,frame
 function position(){
  frame=0
  if(!anchor?.isConnected){bar.hidden=true;return}
  const b=anchor.getBoundingClientRect(),s=root.querySelector('#surface').getBoundingClientRect()
  const v=window.visualViewport,top=Math.max(s.top+34,v?.offsetTop||0),bottom=Math.min(s.bottom,(v?.height||innerHeight)+(v?.offsetTop||0))
  bar.hidden=b.bottom<top||b.top>bottom||b.right<s.left||b.left>s.right
  if(bar.hidden)return
  const w=bar.offsetWidth,h=bar.offsetHeight
  bar.style.left=Math.max(5,Math.min(innerWidth-w-5,Math.max(s.left+3,Math.min(s.right-w-3,b.left+b.width/2-w/2))))+'px'
  bar.style.top=Math.max(top+2,Math.min(bottom-h-3,b.top-h-11>=top?b.top-h-11:b.bottom+11))+'px'
 }
 function schedule(){if(anchor&&!frame)frame=requestAnimationFrame(position)}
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
  field('weight').value=(style.bold?'1':'0')+(style.italic?'1':'0')
  bar.querySelector('b').classList.toggle('isBold',!!style.bold)
  field('color').value=style.color
 }
 return {sync,schedule,hide(){anchor=null;bar.hidden=true},show(ring,style){
  if(!bar.isConnected)root.append(bar)
  anchor=ring;sync(style);position()
 }}
}

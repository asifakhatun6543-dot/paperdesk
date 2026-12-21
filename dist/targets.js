// Decimal sizes keep results below both decimal upload limits and binary equivalents.
export const presets=['100kb','200kb','300kb','400kb','500kb','1mb']
export const compressors={
 compress:'Try lossless compression first. If necessary, reduce resolution and JPEG quality. Image-only pages lose searchable text, links and form fields.',
 compact:'Repack without rasterizing text. If the file still exceeds your limit, try Compress PDF for stronger compression.',
 jpgsmall:'Reduce JPEG quality and, if needed, pixel dimensions. Transparent areas become white.',
 officezip:'Repack the Office file first, then reduce embedded JPEG and PNG images if necessary. Text and worksheets stay editable.'
}
export const sizeLabel=s=>s.replace(/([a-z]+)/,m=>' '+m.toUpperCase())
export function targetBytes(value,unit){
 const factor={KB:1e3,MB:1e6,GB:1e9}[unit]
 const bytes=Number(value)*factor
 if(!Number.isFinite(bytes)||bytes<1||bytes>Number.MAX_SAFE_INTEGER)throw Error('Enter a positive target size of at least one byte.')
 return Math.floor(bytes+Number.EPSILON*bytes)
}
export function controls(id){
 if(!compressors[id])return ''
 return `<fieldset class="sizes"><legend>Target file size</legend><div class="sizeList">
 ${['auto',...presets,'custom'].map(s=>`<button type="button" data-limit="${s}" aria-pressed="${s==='auto'}">${s==='auto'?'Auto':s==='custom'?'Custom':sizeLabel(s)}</button>`).join('')}
 </div><div id="customLimit" hidden><label>Under<input id="limitValue" inputmode="decimal" type="number" min="0.000000001" step="any" required placeholder="e.g. 1.5"></label>
 <label>Unit<select id="limitUnit"><option>KB</option><option selected>MB</option><option>GB</option></select></label></div>
 <p class="hint" id="limitHelp"></p></fieldset>`
}
export function setupLimit(id,form){
 const buttons=[...form.querySelectorAll('[data-limit]')]
 if(!buttons.length)return
 const custom=form.querySelector('#customLimit')
 function choose(s){
  buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.limit===s))
  custom.hidden=s!=='custom'
  form.querySelector('#limitHelp').textContent=s==='auto'?'Use the standard settings without a size limit.':compressors[id]+' Size targets are best effort.'
 }
 for(const b of buttons)b.onclick=()=>{
  choose(b.dataset.limit)
  form.dispatchEvent(new Event('input',{bubbles:true}))
  if(!custom.hidden)form.querySelector('#limitValue').focus()
 }
 const q=new URLSearchParams(location.search),s=q.get('target')
 choose(q.get('tool')===id&&(presets.includes(s)||s==='custom')?s:'auto')
}
export function readLimit(form){
 const s=form.querySelector('[data-limit][aria-pressed="true"]')?.dataset.limit
 if(!s||s==='auto')return null
 if(s!=='custom')return targetBytes(s.slice(0,-2),s.slice(-2).toUpperCase())
 return targetBytes(form.querySelector('#limitValue').value,form.querySelector('#limitUnit').value)
}
export const lengthOf=data=>data.size??data.byteLength
// Each pass uses the original pixels. Bound the work even when a file cannot fit.
export async function fitTarget(limit,encode,original=null){
 let best=original,low=0,high=1
 if(best&&lengthOf(best)<limit)return best
 for(let pass=0;pass<8;pass++){
  const ratio=pass===0?1:pass===1?0:(low+high)/2
  const output=await encode(ratio)
  if(lengthOf(output)<limit){
   if(pass===0)return output
   best=output
   low=ratio
  }else{
   if(!best||lengthOf(output)<lengthOf(best))best=output
   if(pass===1)break
   high=ratio
  }
 }
 return best
}

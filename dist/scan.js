// All scan rectangles are normalized to the original image, not the preview.
export function rectPixels(box,W,H){
 const x=Math.max(0,Math.floor(box.x*W)),y=Math.max(0,Math.floor(box.y*H))
 return {x,y,w:Math.max(1,Math.min(W,Math.ceil((box.x+box.w)*W))-x),h:Math.max(1,Math.min(H,Math.ceil((box.y+box.h)*H))-y)}
}
// Select strokes against local paper, protecting thin continuous table rules.
// Work from the untouched source so one repaired pixel never feeds another.
export function removeInk(data,w,h,pad){
 const n=w*h,lum=new Uint8Array(n),hist=new Uint32Array(256),mask=new Uint8Array(n)
 const value=i=>Math.round((.299*data[i]+.587*data[i+1]+.114*data[i+2])*data[i+3]/255+255-data[i+3])
 for(let p=0;p<n;p++)hist[lum[p]=value(p*4)]++
 function quantile(limit){
  for(let i=0;i<256;i++)if((limit-=hist[i])<=0)return i
  return 255
 }
 const mid=quantile(n*.5),lo=quantile(n*.015),hi=quantile(n*.985)
 const dark=mid-lo>=hi-mid,sign=dark?1:-1
 const paper=quantile(n*(dark ? .78 : .22))
 const contrast=Math.max(12,sign*(paper-(dark?lo:hi)))
 const threshold=Math.max(12,contrast*.38)
 const strength=p=>sign*(paper-lum[p])
 for(let p=0;p<n;p++)if(strength(p)>=threshold)mask[p]=1
 // Value 2 is original ink belonging to the page structure, not the text.
 function rule(start,step,length){
  let count=0
  for(let k=0;k<length;k++)if(mask[start+k*step])count++
  if(count>=length*.94&&length>=6)for(let k=0;k<length;k++)mask[start+k*step]=2
 }
 for(let y=0;y<h;y++)rule(y*w,1,w)
 for(let x=0;x<w;x++)rule(x,w,h)
 const core=mask.slice()
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const p=y*w+x
  if(core[p]||strength(p)<5)continue
  const adjacent=core[p+1]===1||core[p-1]===1||core[p+w]===1||core[p-w]===1
  // Keep colored fibers on light paper beside dark printed letters.
  const i=p*4,chroma=Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])
  if(adjacent&&!(dark&&chroma>15&&Math.max(data[i],data[i+1],data[i+2])>paper-10))mask[p]=1
 }
 // Choose the closest pair with similar colors across each stroke. Never
 // sample a border, another letter, or the opposite edge of a table cell.
 const directions=[[1,0],[0,1],[1,1],[1,-1],[2,1],[2,-1],[1,2],[1,-2]]
 const src=data.slice(),reach=Math.min(32,Math.max(5,Math.ceil(h*.6)))
 const inset=Math.max(0,pad-1)
 for(let y=inset;y<h-inset;y++)for(let x=inset;x<w-inset;x++){
  const p=y*w+x
  if(mask[p]!==1)continue
  if(x<pad||y<pad||x>=w-pad||y>=h-pad){
   const inner=Math.max(pad,Math.min(h-pad-1,y))*w+Math.max(pad,Math.min(w-pad-1,x))
   if(core[inner]!==1)continue
  }
  let best=Infinity,left=-1,right=-1,mix=0
  for(const [dx,dy] of directions){
   const stride=dx+dy*w
   let a=1,b=1
   while(a<=reach&&x-a*dx>=0&&y-a*dy>=0&&y-a*dy<h&&mask[p-a*stride]===1)a++
   while(b<=reach&&x+b*dx<w&&y+b*dy>=0&&y+b*dy<h&&mask[p+b*stride]===1)b++
   const u=p-a*stride,v=p+b*stride
   const okA=a<=reach&&x-a*dx>=0&&y-a*dy>=0&&y-a*dy<h&&!mask[u]
   const okB=b<=reach&&x+b*dx<w&&y+b*dy>=0&&y+b*dy<h&&!mask[v]
   if(!okA&&!okB)continue
   const d=Math.hypot(dx,dy)
   const fiber=okA&&okB&&dark&&strength(u)>10&&strength(v)>10&&Math.abs(lum[u]-lum[v])<22
   const score=okA&&okB?(a+b)*d+Math.abs(lum[u]-lum[v])*.32-(fiber?3:0):100+(okA?a:b)*d
   if(score>=best)continue
   best=score;left=4*(okA?u:v);right=4*(okB?v:u);mix=a/(a+b)
  }
  if(left!==-1)for(let k=0;k<4;k++)data[p*4+k]=Math.round(src[left+k]*(1-mix)+src[right+k]*mix)
 }
}

// Clean an OCR-only copy. Long grid lines and faint colored paper patterns
// can otherwise merge several cells into a single word.
export function prepareScan(data,w,h){
 const lum=new Uint8Array(w*h)
 let light=0
 for(let p=0;p<lum.length;p++){
  const i=4*p
  lum[p]=Math.max(data[i],data[i+1],data[i+2])
  if(lum[p]>207)light++
 }
 if(light<lum.length*.55)return false
 const lines=new Uint8Array(w*h)
 let grid=false
 function detect(start,stride,size){
  let run=0
  for(let i=0;i<=size;i++){
   if(i<size&&lum[start+i*stride]<145){run++;continue}
   if(run>=Math.max(48,size*.14)){
    const axis=stride===1?1:2
    for(let j=i-run;j<i;j++){
     const idx=start+j*stride
     lines[idx]|=axis
     if(lines[idx]===3)grid=true
    }
   }
   run=0
  }
 }
 for(let y=0;y<h;y++)detect(y*w,1,w)
 for(let x=0;x<w;x++)detect(x,w,h)
 if(!grid)return false
 for(let p=0;p<lum.length;p++){
  const i=p*4
  // Retain high-saturation colored lettering on the OCR copy.
  const low=Math.min(data[i],data[i+1],data[i+2])
  const v=lines[p]?255:Math.min(255,low<95?low:lum[p]*1.15)
  data[i]=data[i+1]=data[i+2]=v
 }
 return true
}
export function cleanBox(canvas,box){
 const g=canvas.getContext('2d'),{x,y,w,h}=rectPixels(box,canvas.width,canvas.height)
 const pad=Math.min(5,Math.max(2,Math.ceil(h*.09)),x,y,canvas.width-x-w,canvas.height-y-h)
 if(w<1||h<1||pad<0)return
 const part=g.getImageData(x-pad,y-pad,w+pad*2,h+pad*2)
 removeInk(part.data,part.width,part.height,pad)
 g.putImageData(part,x-pad,y-pad,pad,pad,w,h)
}
export function drawFitted(g,text,x,y,w,h){
 const metrics=g.measureText(text)
 const high=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent
 const scale=Math.min(1,h/Math.max(1,high),w/Math.max(1,metrics.width))
 g.save()
 g.beginPath();g.rect(x,y,w,h);g.clip()
 g.translate(x,y+(h-high*scale)/2);g.scale(scale,scale)
 g.fillText(text,0,metrics.actualBoundingBoxAscent)
 g.restore()
}
// The hit area may span the entire cell. Only clear the original printed
// lines and never write across a rule, even when the image has been rescaled.
// A paired selection is an editing convenience. Typing on one row must
// not rasterize the other row using its (possibly imperfect) OCR text.
export function unchangedScanLine(r,i,lines){
 const {layout,size,color}=r.scan
 return !r.removed&&lines.length===layout.lines.length&&lines[i]===layout.lines[i].text&&
  r.size===size&&r.color===color&&r.font==='Arial'&&!r.bold&&!r.italic
}
function clearWordLines(c,r){
 const g=c.getContext('2d'),{layout,box}=r.scan
 const sx=c.width/layout.width,sy=c.height/layout.height
 const left=Math.round(box.x*c.width),right=Math.round((box.x+box.w)*c.width)
 const top=Math.round(box.y*c.height),bottom=Math.round((box.y+box.h)*c.height)
 const text=r.text.split('\n')
 for(const [i,l] of layout.lines.entries()){
  if(unchangedScanLine(r,i,text))continue
  const x=Math.max(left,Math.floor(l.x*sx)-1),y=Math.max(top,Math.floor(l.y*sy)-1)
  const w=Math.min(right,Math.ceil((l.x+l.w)*sx)+1)-x,h=Math.min(bottom,Math.ceil((l.y+l.h)*sy)+1)-y
  if(w<=0||h<=0)continue
  const pad=Math.max(0,Math.min(3,x,y,c.width-x-w,c.height-y-h))
  const part=g.getImageData(x-pad,y-pad,w+2*pad,h+2*pad)
  removeInk(part.data,part.width,part.height,pad)
  g.putImageData(part,x-pad,y-pad,pad,pad,w,h)
 }
}

export function wordLineStyle(g,r,index,text,count=1){
 const {layout,box,size}=r.scan,l=layout.lines[index]||layout.lines.at(-1)
 let px=l.size*(r.size||size)/size,baseline=l.baseline
 // Only reflow if the user adds more lines than were originally present.
 if(count>layout.lines.length){
  const lineHeight=box.h*layout.height/count
  px=Math.min(px,lineHeight/1.15)
  baseline=box.y*layout.height+(index+.5)*lineHeight+.33*px
 }
 g.font=(r.italic?'italic ':'')+(r.bold?'bold ':'')+px+'px '+(r.font||'Arial')+',sans-serif'
 const m=g.measureText(text)
 const available=(box.x+box.w)*layout.width-l.x
 const scale=Math.min(l.scale,available/Math.max(1,m.width,m.actualBoundingBoxRight))
 return {px,scale,x:l.x,baseline}
}
function paintWordLines(g,r){
 const {layout,box}=r.scan
 g.save()
 g.scale(g.canvas.width/layout.width,g.canvas.height/layout.height)
 g.beginPath();g.rect(box.x*layout.width,box.y*layout.height,box.w*layout.width,box.h*layout.height);g.clip()
 g.fillStyle=r.color||'#171922'
 g.textBaseline='alphabetic'
 const lines=r.text.split('\n')
 lines.forEach((line,i)=>{
  if(!line||unchangedScanLine(r,i,lines))return
  const {x,baseline,scale}=wordLineStyle(g,r,i,line,lines.length)
  g.save();g.translate(x,baseline);g.scale(scale,1);g.fillText(line,0,0);g.restore()
 })
 g.restore()
}
export function renderPicture(original,edits){
 const c=document.createElement('canvas');c.width=original.width;c.height=original.height
 const g=c.getContext('2d');g.drawImage(original,0,0)
 for(const r of edits)r.scan.layout?clearWordLines(c,r):cleanBox(c,r.scan.box)
 for(const r of edits){
  if(r.removed||!r.text)continue
  if(r.scan.layout){paintWordLines(g,r);continue}
  const {x,y,w,h}=rectPixels(r.scan.box,c.width,c.height)
  const lines=r.text.split('\n')
  if(lines.length>1){
   const lineH=h/lines.length
   const size=Math.max(1,lineH*1.15*(r.size||r.scan.size)/r.scan.size)
   g.font=(r.italic?'italic ':'')+(r.bold?'bold ':'')+size+'px '+(r.font||'Arial')+',sans-serif'
   g.fillStyle=r.color||'#171922'
   lines.forEach((line,idx)=>{if(line)drawFitted(g,line,x,y+idx*lineH,w,lineH)})
  }else{
   const size=Math.max(1,h*1.27*(r.size||r.scan.size)/r.scan.size)
   g.font=(r.italic?'italic ':'')+(r.bold?'bold ':'')+size+'px '+(r.font||'Arial')+',sans-serif'
   g.fillStyle=r.color||'#171922'
   drawFitted(g,r.text,x,y,w,h)
  }
 }
 return c
}
export function sourceCanvas(image){
 const W=image.naturalWidth||image.width,H=image.naturalHeight||image.height
 if(!W||!H||W*H>33000000)throw Error('This picture is too large to scan safely in this tab.')
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 canvas.getContext('2d').drawImage(image,0,0)
 return canvas
}
export function scanLines(data){
 const result=[]
 for(const block of data.blocks||[])for(const paragraph of block.paragraphs||[]){
  for(const line of paragraph.lines||[]){
   const words=line.words?.length?line.words:[line]
   for(const word of words){
    const text=word.text?.trim()
    if(!text||!word.bbox)continue
    if(word.confidence!=null&&word.confidence<18)continue
    if(!/[\p{L}\p{N}&@#+:\-/]/u.test(text))continue
    if(text.length===1&&word.confidence!=null&&word.confidence<20)continue
    const {x0,y0,x1,y1}=word.bbox,w=x1-x0,h=y1-y0
    // A URL or long identifier can be one OCR token.
    if(w<2||h<4||h>w*14||w>h*24&&(!/[\p{L}\p{N}]/u.test(text)||w>h*Math.max(24,text.length*1.8)))continue
    result.push({text,x:x0,y:y0,w,h})
   }
  }
 }
 return result
}

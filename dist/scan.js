// All scan rectangles are normalized to the original image, not the preview.
export function rectPixels(box,W,H){
 const x=Math.max(0,Math.floor(box.x*W)),y=Math.max(0,Math.floor(box.y*H))
 return {x,y,w:Math.max(1,Math.min(W,Math.ceil((box.x+box.w)*W))-x),h:Math.max(1,Math.min(H,Math.ceil((box.y+box.h)*H))-y)}
}
// Estimate the paper across each column and row. Only change pixels that
// differ from both local estimates. Continuous rules and gradients can pass
// through a letter, unlike with an opaque rectangular cover.
export function removeInk(data,w,h,pad){
 const original=data.slice()
 const mix=(a,b,t)=>Math.round(a+(b-a)*t)
 const delta=(a,b)=>Math.abs(original[a]-original[b])+Math.abs(original[a+1]-original[b+1])+Math.abs(original[a+2]-original[b+2])+Math.abs(original[a+3]-original[b+3])
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=(y*w+x)*4,l=y*w*4,r=l+(w-1)*4,t=x*4,b=t+(h-1)*w*4
  const vertical=delta(t,b)<=delta(l,r)
  let diffV=0,diffH=0
  for(let k=0;k<4;k++){
   diffV+=Math.abs(original[i+k]-mix(original[t+k],original[b+k],y/(h-1)))
   diffH+=Math.abs(original[i+k]-mix(original[l+k],original[r+k],x/(w-1)))
  }
  if(diffV<12||diffH<12)continue
  // Outside the glyph bounds retain unrelated details in the margin.
  if((x<pad||x>=w-pad||y<pad||y>=h-pad)&&Math.min(diffV,diffH)>240)continue
  for(let k=0;k<4;k++)data[i+k]=vertical?mix(original[t+k],original[b+k],y/(h-1)):mix(original[l+k],original[r+k],x/(w-1))
 }
}
export function cleanBox(canvas,box){
 const g=canvas.getContext('2d'),{x,y,w,h}=rectPixels(box,canvas.width,canvas.height)
 const pad=Math.min(5,Math.max(2,Math.ceil(h*.09)),x,y,canvas.width-x-w,canvas.height-y-h)
 if(w<1||h<1||pad<0)return
 const part=g.getImageData(x-pad,y-pad,w+pad*2,h+pad*2)
 removeInk(part.data,part.width,part.height,pad)
 g.putImageData(part,x-pad,y-pad)
}
export function renderPicture(original,edits){
 const c=document.createElement('canvas');c.width=original.width;c.height=original.height
 const g=c.getContext('2d');g.drawImage(original,0,0)
 for(const r of edits)cleanBox(c,r.scan.box)
 for(const r of edits){
  if(r.removed||!r.text)continue
  const {x,y,w,h}=rectPixels(r.scan.box,c.width,c.height)
  const size=Math.max(1,h*1.27*(r.size||r.scan.size)/r.scan.size)
  g.font=(r.italic?'italic ':'')+(r.bold?'bold ':'')+size+'px '+(r.font||'Arial')+',sans-serif'
  g.fillStyle=r.color||'#171922'
  const metrics=g.measureText(r.text)
  g.fillText(r.text,x,y+(h+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2,w)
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
    if(!text||!word.bbox||word.confidence<18)continue
    const {x0,y0,x1,y1}=word.bbox
    if(x1>x0&&y1>y0)result.push({text,x:x0,y:y0,w:x1-x0,h:y1-y0})
   }
  }
 }
 return result
}

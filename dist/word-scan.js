// Coordinates stay in source pixels until the final conversion for the page.
// Trace local segments instead of projecting a column across unrelated tables.
export function tableCells(data,W,H){
 const ink=new Uint8Array(W*H)
 for(let i=0;i<ink.length;i++){
  const p=i*4,r=data[p],g=data[p+1],b=data[p+2],hi=Math.max(r,g,b)
  ink[i]=data[p+3]>128&&(hi<155||hi<207&&g<177&&b<177||hi<218&&hi-Math.min(r,g,b)<26)
 }
 function segments(rows,cols,stride,step,min){
  const out=[]
  for(let a=0;a<rows;a++){
   let start=-1,last=0,hits=0
   for(let b=0;b<=cols;b++){
    if(b<cols&&ink[a*stride+b*step]){
     if(start<0)start=b
     last=b;hits++
    }else if(start>=0&&(b===cols||b-last>1)){
     if(last-start+1>=min&&hits>=(last-start+1)*.93){
      let prev
      for(let k=out.length-1;k>=0&&out[k].end>=a-2;k--){
       const t=out[k]
       if(t.end===a-1&&Math.min(t.to,last)-Math.max(t.from,start)>.75*Math.min(last-start,t.to-t.from)){prev=t;break}
      }
      if(prev){
       prev.end=a
       if(last-start>prev.to-prev.from){prev.from=start;prev.to=last}
      }else out.push({at:a,end:a,from:start,to:last})
      if(out.length>3000)return []
     }
     start=-1;hits=0
    }
   }
  }
  return out.filter(t=>t.end-t.at<Math.max(5,min*.3))
 }
 const rows=segments(H,W,W,1,Math.max(24,Math.round(W*.035)))
 const cols=segments(W,H,1,W,Math.max(18,Math.round(H*.021)))
 const cells=[]
 const meets=(a,b)=>a.from<=b.end+2&&a.to>=b.at-2
 let work=0
 for(let i=0;i<rows.length;i++){
  const top=rows[i],y=top.end+1
  const walls=cols.filter(c=>meets(top,c)&&meets(c,top)&&c.to>top.end+6)
  if(walls.length<2)continue
  const used=new Set()
  const limit=Math.max(...walls.map(c=>c.to))+2
  for(let k=i+1;k<rows.length&&rows[k].at<=limit;k++){
   const bottom=rows[k],h=bottom.at-y
   if(h<7)continue
   if((work+=walls.length)>2000000)return []
   const edges=walls.filter(c=>meets(bottom,c)&&meets(c,bottom))
   for(let j=1;j<edges.length;j++){
    const left=edges[j-1],right=edges[j],x=left.end+1,w=right.at-x
    if(w<16||used.has(left))continue
    // A shorter row or a partial column inside rules out a spanning candidate.
    if(rows.slice(i+1,k).some(r=>r.at>y+2&&r.end<bottom.at-2&&meets(r,left)&&meets(r,right)))continue
    if(cols.some(c=>c.at>x+1&&c.end<right.at-2&&c.from<=y+1&&c.to>=y+h-2))continue
    used.add(left)
    cells.push({x,y,w,h,id:'cell-'+x+'-'+y})
    if(cells.length>750)return []
   }
  }
 }
 // Ignore isolated frames, logos and page outlines.
 const neighbors=new Set()
 for(const a of cells)for(const b of cells){
  if(a===b)continue
  if(Math.abs(a.x+a.w-b.x)<=6&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>4||
     Math.abs(a.y+a.h-b.y)<=6&&Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>6){
   neighbors.add(a);neighbors.add(b)
  }
 }
 const result=[]
 for(const c of cells){
  if(neighbors.has(c)&&!result.some(r=>intersects(r,c)))result.push(c)
 }
 return result
}

const intersects=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h

// Measure the printed rows independently of Tesseract's word fragments.
// Faint ruling, colored annotations and security patterns are excluded from the
// geometry pass. The original picture remains the source for every repaint.
export function cellLines(data,W,cell){
 const {x,y,w,h}=cell,lines=[]
 const rows=[]
 for(let v=y;v<y+h;v++){
  let left=x+w,right=-1,n=0
  for(let u=x;u<x+w;u++){
   const i=(v*W+u)*4,hi=Math.max(data[i],data[i+1],data[i+2])
   if(hi>140||data[i+3]<128)continue
   left=Math.min(left,u);right=u;n++
  }
  if(n&&n<w*.92)rows.push({v,left,right,n})
 }
 for(const row of rows){
  const {v,left,right}=row,last=lines.at(-1)
  if(!last||v>last.y+last.h){
   lines.push({x:left,y:v,w:right-left+1,h:1})
  }else{
   const end=Math.max(right+1,last.x+last.w)
   last.x=Math.min(left,last.x);last.w=end-last.x;last.h=v-last.y+1
  }
 }
 return lines.filter(l=>l.h>=3&&l.w>=1)
}

export function joinFragments(words){
 let text='',last
 for(const t of words.sort((a,b)=>a.x-b.x)){
  if(last){
   const gap=t.x-last.x-last.w,h=Math.max(last.h,t.h)
   const number=/\d[.,:/-]?$/.test(text)&&/^[.,:/-]?\d/.test(t.text)
   if(gap>h*(number ? .31 : .16)&&!/^[,.:;!?%)]/.test(t.text)&&!/[(/-]$/.test(text))text+=' '
  }
  text+=t.text;last=t
 }
 return text
}
function bitmap(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true})
 g.fillStyle='white';g.fillRect(0,0,w,h)
 return g
}
function measure(g,line){
 g.font='100px Arial, sans-serif'
 const m=g.measureText(line.text||'H')
 const a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent
 const size=line.h*100/Math.max(65,a+d)
 return {...line,size,baseline:line.y+line.h-d*size/100,
  scale:Math.min(1.2,Math.max(.65,line.w*100/Math.max(1,m.width*size)))}
}
function groupOutside(words,cells){
 const rows=[]
 for(const t of words.sort((a,b)=>a.y-b.y||a.x-b.x)){
  if(cells.some(c=>intersects(c,t)))continue
  const row=rows.findLast(r=>Math.abs(r.y+r.h/2-t.y-t.h/2)<.45*Math.max(r.h,t.h))
  if(row)row.words.push(t)
  else rows.push({...t,words:[t]})
 }
 const lines=[]
 for(const row of rows){
  let line
  for(const t of row.words.sort((a,b)=>a.x-b.x)){
   const gap=line?t.x-line.x-line.w:Infinity
   if(!line||gap>1.6*Math.max(line.h,t.h)||cells.some(c=>intersects(c,{...line,w:t.x+t.w-line.x}))){
    line={...t,words:[t]};lines.push(line)
   }else{
    line.w=Math.max(line.w,t.x+t.w-line.x)
    const end=Math.max(line.y+line.h,t.y+t.h)
    line.y=Math.min(line.y,t.y);line.h=end-line.y;line.words.push(t)
   }
  }
 }
 return lines.map(({words,...line})=>({...line,text:joinFragments(words)}))
}

// Stack text strips on a disposable canvas. Each strip has a known owner
// before recognition, so even one OCR word spanning two columns cannot mix them.
async function readStrips(lines,source,recognize){
 let retries=16
 for(let start=0;start<lines.length;){
  const batch=[]
  let width=0,height=0
  while(start<lines.length&&batch.length<64){
   const {l,cell}=lines[start],scale=Math.min(5,42/l.h,1800/l.w)
   const w=Math.ceil(l.w*scale),h=Math.ceil(l.h*scale)
   if(batch.length&&Math.max(width,w+32)*(height+h+40)>3200000)break
   batch.push({l,cell,w,h,y:height+20,words:[]})
   width=Math.max(width,w+32);height+=h+40;start++
  }
  const g=bitmap(width,height)
  g.imageSmoothingQuality='high'
  for(const {l,cell,w,h,y} of batch){
   const x0=Math.max(cell.x,l.x-2),y0=Math.max(cell.y,l.y-2)
   const sw=Math.min(cell.x+cell.w,l.x+l.w+2)-x0
   const sh=Math.min(cell.y+cell.h,l.y+l.h+2)-y0
   const sx=w/l.w,sy=h/l.h
   g.drawImage(source,x0,y0,sw,sh,16+(x0-l.x)*sx,y+(y0-l.y)*sy,sw*sx,sh*sy)
  }
  const words=await recognize(g.canvas,'6')
  for(const t of words){
   const mid=t.y+t.h/2
   const b=batch.find(b=>mid>=b.y-4&&mid<=b.y+b.h+4)
   if(b)b.words.push(t)
  }
  for(const {l,words} of batch){
   l.text=joinFragments(words)
   // Sparse single characters and short numbers can disappear from a block
   // recognition pass. Retry just that strip in single-line mode.
   if(!l.text&&retries>0){
    retries--
    const scale=Math.min(6,40/l.h,1800/l.w)
    const crop=bitmap(Math.ceil(l.w*scale)+32,Math.ceil(l.h*scale)+32)
    crop.drawImage(source,l.x,l.y,l.w,l.h,16,16,l.w*scale,l.h*scale)
    l.text=joinFragments(await recognize(crop.canvas,'7'))
    crop.canvas.width=0
   }
  }
  g.canvas.width=0
 }
}

export async function wordScan(source,worker,signal,sampleInk){
 const factor=Math.min(1,Math.sqrt(10000000/(source.width*source.height)))
 const W=Math.max(1,Math.round(source.width*factor)),H=Math.max(1,Math.round(source.height*factor))
 const g=bitmap(W,H)
 g.drawImage(source,0,0,W,H)
 const image=g.getImageData(0,0,W,H),data=image.data
 const cells=tableCells(data,W,H)
 const recognize=async(c,mode)=>{
  signal?.throwIfAborted()
  await worker.setParameters({tessedit_pageseg_mode:mode})
  const {data}=await worker.recognize(c,{},{blocks:true,text:true})
  signal?.throwIfAborted()
  const result=[]
  for(const block of data.blocks||[])for(const para of block.paragraphs||[])for(const line of para.lines||[]){
   for(const t of line.words?.length?line.words:[line]){
    const text=t.text?.trim(),b=t.bbox
    if(text&&b&&b.x1>b.x0&&b.y1>b.y0)result.push({text,x:b.x0,y:b.y0,w:b.x1-b.x0,h:b.y1-b.y0})
   }
  }
  return result
 }
 const regions=[]
 for(const c of cells){
  const lines=cellLines(data,W,c)
  if(lines.length)regions.push({cell:c,lines})
 }
 if(cells.length){
  for(let i=0;i<data.length;i+=4){
   const v=Math.max(data[i],data[i+1],data[i+2])
   data[i]=data[i+1]=data[i+2]=v
  }
  g.putImageData(image,0,0)
  await readStrips(regions.flatMap(({cell,lines})=>lines.map(l=>({cell,l}))),g.canvas,recognize)
  // Drop faint coloured strokes on the page copy, after line recognition.
  g.drawImage(source,0,0,W,H)
  const outside=g.getImageData(0,0,W,H),p=outside.data
  for(let i=0;i<p.length;i+=4){
   const hi=Math.max(p[i],p[i+1],p[i+2]),lo=Math.min(p[i],p[i+1],p[i+2])
   if(hi>120&&lo>65&&hi-lo>30)p[i]=p[i+1]=p[i+2]=255
  }
  g.putImageData(outside,0,0)
  for(const c of cells)g.fillRect(c.x-2,c.y-2,c.w+4,c.h+4)
 }
 const scale=Math.min(4,Math.sqrt(6000000/(W*H)),Math.max(1,1700/W))
 const page=bitmap(Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale)))
 page.drawImage(g.canvas,0,0,page.canvas.width,page.canvas.height)
 const sx=W/page.canvas.width,sy=H/page.canvas.height
 const words=(await recognize(page.canvas,'11')).filter(t=>!/^\|+$/.test(t.text)).map(t=>({text:t.text,x:t.x*sx,y:t.y*sy,w:t.w*sx,h:t.h*sy}))
 for(const l of groupOutside(words,cells)){
  if(/[\p{L}\p{N}]/u.test(l.text)&&!regions.some(r=>!r.cell&&intersects(r.lines[0],l)))regions.push({lines:[l]})
 }
 g.drawImage(source,0,0,W,H)
 const norm=b=>({x:b.x/W,y:b.y/H,w:b.w/W,h:b.h/H})
 return regions.map(({cell,lines})=>{
  const box=norm(cell||lines[0])
  const layout={width:W,height:H,lines:lines.map(l=>measure(g,l))}
  const l=lines[0]
  const color=sampleInk(g.getImageData(l.x,l.y,Math.max(1,l.w),Math.max(1,l.h)).data)
  return {color,text:lines.map(l=>l.text).join('\n'),box,cellId:cell?.id,layout}
 })
}

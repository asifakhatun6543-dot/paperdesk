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
   const tight=/^[,.:;!?%)]/.test(t.text)||/[(]$/.test(text)
   const separator=/^[&/]$/.test(t.text)||/^[&/]$/.test(last.text)
   if(gap>h*(tight ? .45 : number ? .31 : separator ? .10 : .16))text+=' '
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
   if(!line||gap>(/[&:/-]$/.test(line.words.at(-1).text)||/^[&:/-]/.test(t.text)?3:2)*Math.max(line.h,t.h)||cells.some(c=>intersects(c,{...line,w:t.x+t.w-line.x}))){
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
 // Similar widths use less blank canvas. Each item writes back to its
 // original line so batching never changes reading order.
 if(lines.length>24)lines.sort((a,b)=>a.l.w/a.l.h-b.l.w/b.l.h)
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
  for(const {l,words,w,h} of batch){
   l.text=joinFragments(words)
   // Sparse single characters and short numbers can disappear from a block
   // recognition pass. Retry just that strip in single-line mode.
   const missesEdge=words.length&&(words[0].x-16>h*.65||16+w-words.at(-1).x-words.at(-1).w>h*.65)
   const missesMiddle=words.some((word,i)=>i&&word.x-words[i-1].x-words[i-1].w>h*1.6)
   if((!l.text||missesEdge||missesMiddle)&&retries>0){
    retries--
    const scale=Math.min(6,40/l.h,1800/l.w)
    const crop=bitmap(Math.ceil(l.w*scale)+32,Math.ceil(l.h*scale)+32)
    crop.drawImage(source,l.x,l.y,l.w,l.h,16,16,l.w*scale,l.h*scale)
    const candidate=joinFragments(await recognize(crop.canvas,'7'))
    const readable=t=>t.replace(/[^\p{L}\p{N}&:/-]/gu,'').length
    if(!l.text||readable(candidate)>readable(l.text)&&[...l.text.matchAll(/[&:/-]/g)].every(m=>candidate.includes(m[0])))l.text=candidate
    crop.canvas.width=0
   }
  }
  g.canvas.width=0
 }
}

export async function wordScan(source,worker,signal,sampleInk,displayWidth=source.width){
 const factor=Math.min(1,Math.sqrt(10000000/(source.width*source.height)))
 const W=Math.max(1,Math.round(source.width*factor)),H=Math.max(1,Math.round(source.height*factor))
 const g=bitmap(W,H)
 g.drawImage(source,0,0,W,H)
 const image=g.getImageData(0,0,W,H),data=image.data
 const cells=tableCells(data,W,H)
 const lines=printedLines(data,W,H,cells)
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
 // Table rows and dark text can use one grayscale buffer and OCR batch.
 // Only run the separate colored-ink pass when such lines actually exist.
 const plain=regions.flatMap(({cell,lines})=>lines.map(l=>({cell,l})))
 const colored=[]
 for(const l of lines)(l.colored?colored:plain).push({cell:{x:0,y:l.y-1,w:W,h:l.h+2},l})
 for(const strips of [plain,colored]){
  if(!strips.length)continue
  const pixels=strips===plain?image:g.getImageData(0,0,W,H),p=pixels.data
  for(let i=0;i<p.length;i+=4){
   const v=strips===plain?Math.max(p[i],p[i+1],p[i+2]):Math.min(255,Math.max(0,Math.min(p[i],p[i+1],p[i+2])*1.8-65))
   p[i]=p[i+1]=p[i+2]=v
  }
  g.putImageData(pixels,0,0)
  await readStrips(strips,g.canvas,recognize)
  g.drawImage(source,0,0,W,H)
 }
 if(lines.length){
  // Keep a visibly printed row clickable even if both OCR attempts fail.
  const readable=lines.filter(l=>/[\p{L}\p{N}&:/-]/u.test(l.text)||!l.colored&&l.w>=l.h*3)
  regions.push(...pairLines(readable,cells,displayWidth/W))
 }
 if(!regions.some(r=>!r.cell)){
  g.drawImage(source,0,0,W,H)
  for(const c of cells)g.fillRect(c.x-2,c.y-2,c.w+4,c.h+4)
  const scale=Math.min(4,Math.sqrt(6000000/(W*H)),Math.max(1,1700/W))
  const page=bitmap(Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale)))
  page.drawImage(g.canvas,0,0,page.canvas.width,page.canvas.height)
  const sx=W/page.canvas.width,sy=H/page.canvas.height
  const words=(await recognize(page.canvas,'11')).filter(t=>!/^\|+$/.test(t.text)).map(t=>({text:t.text,x:t.x*sx,y:t.y*sy,w:t.w*sx,h:t.h*sy}))
  for(const l of groupOutside(words,cells)){
   if(/[\p{L}\p{N}]/u.test(l.text)&&!regions.some(r=>!r.cell&&intersects(r.lines[0],l)))regions.push({lines:[l]})
  }
 }
 g.drawImage(source,0,0,W,H)
 const norm=b=>({x:b.x/W,y:b.y/H,w:b.w/W,h:b.h/H})
 return regions.map(({cell,lines,bounds})=>{
  const box=norm(cell||bounds||lines[0])
  const layout={width:W,height:H,lines:lines.map(l=>measure(g,l))}
  const l=lines[0]
  const color=sampleInk(g.getImageData(l.x,l.y,Math.max(1,l.w),Math.max(1,l.h)).data)
  return {color,text:lines.map(l=>l.text).join('\n'),box,cellId:cell?.id,layout}
 })
}
// Find line extents from ink, independently of which symbols OCR can read.
// Work in two passes so tinted paper doesn't join the rows of dark print.
export function printedLines(data,W,H,cells=[]){
 const ink=new Uint8Array(W*H),result=[]
 let dark=0
 for(let p=0;p<ink.length;p++){
  const i=p*4,r=data[i],g=data[i+1],b=data[i+2]
  if(data[i+3]<128)continue
  if(Math.max(r,g,b)<132||Math.max(r,g,b)<158&&Math.max(r,g,b)-Math.min(r,g,b)<48){ink[p]=1;dark++}
  else if(Math.min(r,g,b)<105&&Math.max(r,g,b)-Math.min(r,g,b)>55)ink[p]=2
 }
 if(dark>ink.length*.4)return []
 for(const c of cells){
  for(let y=Math.max(0,c.y-3);y<Math.min(H,c.y+c.h+3);y++)
   ink.fill(0,y*W+Math.max(0,c.x-3),y*W+Math.min(W,c.x+c.w+3))
 }
 // Vertical rules and scrollbars do not count as ink between baselines.
 for(let x=0;x<W;x++){
  let start=0
  for(let y=0;y<=H;y++){
   if(y<H&&ink[y*W+x]===1)continue
   if(y-start>Math.max(18,H*.14))for(let k=start;k<y;k++)ink[k*W+x]=0
   start=y+1
  }
 }
 for(const type of [1,2]){
  const count=new Uint32Array(H),first=new Int32Array(H).fill(W),lastX=new Int32Array(H).fill(-1)
  for(let p=0;p<ink.length;p++)if(ink[p]===type){
   const y=Math.floor(p/W),x=p%W
   count[y]++;first[y]=Math.min(first[y],x);lastX[y]=x
  }
  const min=type===1?2:Math.max(10,Math.ceil(W*.09))
  for(let y=0;y<H;y++){
   if(count[y]<min)continue
   const top=y
   while(y+1<H&&count[y+1]>=min&&first[y+1]<=lastX[y]+3&&first[y]<=lastX[y+1]+3)y++
   const height=y-top+1
   if(height<3||height>Math.max(48,H*.18))continue
   const columns=new Uint16Array(W)
   for(let j=top;j<=y;j++)for(let x=0;x<W;x++)if(ink[j*W+x]===type)columns[x]++
   let start=-1,last=0,pixels=0,bars=0
   const gap=Math.max(7,height*3.1)
   for(let x=0;x<=W;x++){
    if(x<W&&columns[x]){
     if(start<0)start=x
     pixels+=columns[x];last=x
     if(columns[x]===height)bars++
    }else if(start>=0&&(x===W||x-last>gap)){
     const w=last-start+1,density=pixels/(w*height)
     // Ignore thin decorative strokes, blocks of solid ink and barcodes.
     // A coloured pattern normally continues above and below the band.
     let surrounding=0
     if(type===2){
      for(let j=Math.max(0,top-height);j<Math.min(H,y+height+1);j++){
       if(j<top||j>y)for(let u=start;u<=last;u++)if(ink[j*W+u]===type)surrounding++
      }
     }
     if(w>=height*(type===2?5:.55)&&!(height>24&&density>.42)&&density>.075&&density<.83&&!(height>=12&&bars>=12&&bars*height>=pixels*.84)&&surrounding<pixels*.38){
      let a=top,b=y
      const occupied=v=>{
       for(let u=start;u<=last;u++)if(ink[v*W+u]===type)return true
       return false
      }
      if(a>0&&count[a-1]&&count[a-1]<min&&occupied(a-1))a--
      if(b+1<H&&count[b+1]&&count[b+1]<min&&occupied(b+1))b++
      const l={x:start,y:a,w,h:b-a+1,colored:type===2}
      if(!cells.some(c=>intersects(c,l))&&!result.some(r=>intersects(r,l)))result.push(l)
      if(result.length>600)return []
     }
     start=-1;pixels=bars=0
    }
   }
  }
 }
 return result.sort((a,b)=>a.y-b.y||a.x-b.x)
}

function union(a,b){
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y)
 return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y}
}

// Group at most two close, aligned small rows. Preserve each original line
// independently for the baseline, style and repaint. Never pair across cells.
export function pairLines(lines,cells,displayScale){
 const used=new Set(),regions=[]
 for(const a of lines){
  if(used.has(a))continue
  const group=[a]
  if(a.h*displayScale<14){
   for(const b of lines){
    const gap=b.y-a.y-a.h
    if(a.colored!==b.colored||gap<0||used.has(b)||b.h*displayScale>=14||gap>1.35*Math.max(a.h,b.h))continue
    const aligned=Math.min(...[0,.5,1].map(f=>Math.abs(a.x+f*a.w-b.x-f*b.w)))
    if(aligned>Math.max(a.h,b.h)*2.6||Math.min(a.w,b.w)<.25*Math.max(a.w,b.w))continue
    const box=union(a,b)
    if(cells.some(c=>intersects(c,box))||lines.some(t=>t!==a&&t!==b&&intersects(t,box))||
       regions.some(r=>intersects(r.bounds,box)))continue
    group.push(b);used.add(b);break
   }
  }
  regions.push({lines:group,bounds:union(a,group.at(-1))})
 }
 return regions
}

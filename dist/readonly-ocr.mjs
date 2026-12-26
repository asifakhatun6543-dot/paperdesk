// Read-only OCR geometry. No source pixels are changed or exported.
const finite = Number.isFinite;
export function wordsFromBlocks(data, W, H) {
  const out=[];
  for(const b of data.blocks||[]) for(const p of b.paragraphs||[]) for(const l of p.lines||[]) {
    for(const word of l.words?.length?l.words:[l]) {
      const t=word.text?.trim(), q=word.bbox;
      if(!t||!q||![q.x0,q.y0,q.x1,q.y1].every(finite)) continue;
      const x=Math.max(0,q.x0), y=Math.max(0,q.y0), right=Math.min(W,q.x1), bottom=Math.min(H,q.y1);
      if(right<=x||bottom<=y) continue;
      out.push({text:t,x,y,w:right-x,h:bottom-y,confidence:word.confidence??null});
    }
  }
  return out;
}
// Detect enclosed rectangular compartments on read-only raster.
 // Geometry masks exist in memory only; source pixels are never painted or exported.
export function ruledCells(rgba,W,H) {
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<24||H<24||W*H>12000000||rgba.length!==W*H*4)return [];
  const n=W*H, ink=new Uint8Array(n), barrier=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const p=i*4;
    ink[i]=rgba[p+3]>127&&(.299*rgba[p]+.587*rgba[p+1]+.114*rgba[p+2])<145?1:0;
  }
  // Preserve localized rule segments rather than demanding page-spanning rules.
  const trace=(horizontal,minLength,allowedGap)=>{
    const outer=horizontal?H:W, inner=horizontal?W:H;
    for(let a=0;a<outer;a++){
      let start=-1,last=-1;
      const index=b=>horizontal?a*W+b:b*W+a;
      const finish=()=>{
        if(start<0||last-start+1<minLength)return;
        for(let b=start;b<=last;b++)barrier[index(b)]=1;
      };
      for(let b=0;b<inner;b++){
        if(ink[index(b)]){
          if(start<0)start=b;
          else if(b-last>allowedGap+1){finish();start=b}
          last=b;
        }
      }
      finish();
    }
  };
  trace(true,Math.max(24,Math.round(W*.035)),1);
  trace(false,Math.max(12,Math.round(H*.024)),1);
  // A compartment must be closed by real traced lines. Flood fill without
  // diagonal leakage, and reject nonrectangular cavities or page exterior.
  const queue=new Int32Array(n), seen=new Uint8Array(n), cells=[];
  const minW=Math.max(18,Math.round(W*.025)),minH=Math.max(8,Math.round(H*.013));
  for(let seed=0;seed<n;seed++){
    if(barrier[seed]||seen[seed])continue;
    let head=0,tail=1;queue[0]=seed;seen[seed]=1;
    let left=W,right=-1,top=H,bottom=-1,edge=false;
    const push=i=>{if(!barrier[i]&&!seen[i]){seen[i]=1;queue[tail++]=i;}};
    while(head<tail){
      const i=queue[head++], x=i%W,y=Math.floor(i/W);
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      if(x===0||x===W-1||y===0||y===H-1)edge=true;
      if(x>0)push(i-1);if(x+1<W)push(i+1);if(y>0)push(i-W);if(y+1<H)push(i+W);
    }
    const w=right-left+1,h=bottom-top+1;
    if(edge||w<minW||h<minH||tail/(w*h)<.92)continue;
    // Require support both above/below and left/right of each rectangle.
    const cover=(horizontal,at,from,to)=>{
      let count=0;
      for(let k=from;k<=to;k++)if(barrier[horizontal?at*W+k:k*W+at])count++;
      return count/(to-from+1);
    };
    if(Math.min(cover(true,top-1,left,right),cover(true,bottom+1,left,right),cover(false,left-1,top,bottom),cover(false,right+1,top,bottom))<.85)continue;
    cells.push({x:left,y:top,w,h});
    if(cells.length>160)return []; // complexity limit: remain word-level.
  }
  // Nested or overlapping rectangle candidates are ambiguous: omit both instead
  // of drawing an incorrect or misleading selection ring.
  const intersects=(a,b)=>Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x)&&Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y);
  return cells.filter((c,i)=>!cells.some((d,j)=>j!==i&&intersects(c,d))).sort((a,b)=>a.y-b.y||a.x-b.x).map((c,i)=>({...c,id:'cell:'+i}));
}
export function cellOf(word,cells){
  return cells.find(c=>word.x>=c.x&&word.y>=c.y&&word.x+word.w<=c.x+c.w&&word.y+word.h<=c.y+c.h)||null;
}
const intersection=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
// OCR confidence is a triage signal, not proof of transcription accuracy.
export function meanConfidence(words){
  const valid=words.map(w=>w.confidence).filter(v=>Number.isFinite(v)&&v>=0);
  return valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null;
}
export function needsRetry(words){
  const mean=meanConfidence(words);
  return !words.length||mean===null||mean<65||words.some(w=>Number.isFinite(w.confidence)&&w.confidence<40);
}
const chars=words=>words.reduce((n,w)=>n+(w.text||'').replace(/\s/g,'').length,0);
const comparable=words=>words.map(w=>w.text).join(' ').normalize('NFKC').replace(/\s+/g,' ').trim();
export function chooseReadOnlyCandidate(primary,alternatives){
  let words=primary,changed=false,disagreement=false;
  const startChars=chars(primary),startScore=meanConfidence(primary);
  for(const candidate of alternatives){
    const score=meanConfidence(candidate);
    if(!candidate.length||score===null)continue;
    if(primary.length&&comparable(candidate)!==comparable(primary))disagreement=true;
    const current=meanConfidence(words);
    if(!primary.length){
      if(score>=30&&(current===null||score>current)){words=candidate;changed=true;}
    }else if(chars(candidate)>=Math.ceil(startChars*.75)&&score>=(startScore??0)+8&&score>(current??-1)){
      words=candidate;changed=true;
    }
  }
  return {words,changed,review:needsRetry(words)||disagreement||changed};
}
export function readOnlyRegions(page,cells,recovered,W,H){
  const output=[];
  // A cell crop is an independent OCR result. Never combine across boundaries.
  for(const c of cells){
    const result=recovered.find(r=>r.id===c.id);
    const items=result?.words?.filter(w=>cellOf(w,[c]))||[];
    const fallback=page.filter(w=>cellOf(w,[c]));
    const list=[...items,...fallback.filter(w=>!items.some(i=>intersection(i,w)>0.25*Math.min(i.w*i.h,w.w*w.h)))];
    if(!list.length){output.push({...c,text:'',cellId:c.id,ocrStatus:'unreadable',confidence:null});continue;}
    const sorted=[...list].sort((a,b)=>a.y-b.y||a.x-b.x);
    const rows=[];
    for(const w of sorted){
      let row=rows.find(r=>Math.min(r.bottom,w.y+w.h)-Math.max(r.top,w.y)>=Math.min(r.bottom-r.top,w.h)*.45);
      if(!row)rows.push(row={top:w.y,bottom:w.y+w.h,words:[]});
      row.words.push(w);row.top=Math.min(row.top,w.y);row.bottom=Math.max(row.bottom,w.y+w.h);
    }
    const text=rows.map(r=>r.words.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' ')).join('\n');
    // Full cell selection is intentional; it is not an editable glyph box.
    const confidence=meanConfidence(list);
    output.push({...c,text,cellId:c.id,confidence,ocrStatus:result?.review||needsRetry(list)?'review':'recognized'});
  }
  // Do not invent cell ownership for boxes crossing a rule. Keep outside words
  // separate; cross-cell OCR is reviewable in raw text but not as a misleading ring.
  for(const w of page)if(!cells.some(c=>intersection(c,w)>0))output.push(w);
  return output.map(r=>({text:r.text,cellId:r.cellId,readonly:true,ocrStatus:r.ocrStatus||(needsRetry([r])?'review':'recognized'),confidence:r.confidence??null,box:{x:r.x/W,y:r.y/H,w:r.w/W,h:r.h/H}}));
}
export function cropScale(cell){return Math.min(3,Math.max(1,Math.ceil(36/cell.h)))}
export function normalizeCrop(words,c,pad=8,scale=1){
  return words.map(w=>({...w,x:(w.x-pad)/scale+c.x,y:(w.y-pad)/scale+c.y,w:w.w/scale,h:w.h/scale})).filter(w=>cellOf(w,[c]));
}

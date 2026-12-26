import {wordsFromBlocks,ruledCells,readOnlyRegions,normalizeCrop,cropScale,needsRetry,chooseReadOnlyCandidate} from './readonly-ocr.mjs';
export async function scanReadOnly(source,worker,signal){
  const W=source.width,H=source.height;
  if(!W||!H||W*H>12000000)throw Error('Read-only OCR supports up to 12 megapixels.');
  const check=()=>signal?.throwIfAborted();
  check();
  const g=source.getContext('2d',{willReadFrequently:true});
  const cells=ruledCells(g.getImageData(0,0,W,H).data,W,H);
  const recognize=async(c,psm)=>{
    check();await worker.setParameters({tessedit_pageseg_mode:psm});
    const {data}=await worker.recognize(c,{},{blocks:true,text:true});
    check();return {words:wordsFromBlocks(data,c.width,c.height),rawText:data.text||''};
  };
  const page=await recognize(source,'11'), recovered=[];
  for(const cell of cells){
    check();const crop=document.createElement('canvas'),pad=8;
    let scale=cropScale(cell);
    const prepare=scale=>{
      crop.width=cell.w*scale+2*pad;crop.height=cell.h*scale+2*pad;
      const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);
      ctx.drawImage(source,cell.x,cell.y,cell.w,cell.h,pad,pad,cell.w*scale,cell.h*scale);
    };
    try{
      prepare(scale);
      let primary=[];
      for(const mode of ['6','7','11']){
        const r=await recognize(crop,mode);
        primary=normalizeCrop(r.words,cell,pad,scale);
        if(primary.length)break;
      }
      // Only retry the uncertain cells. A different read is flagged, never
      // treated as a verified correction. Source raster remains untouched.
      const alternatives=[];
      if(needsRetry(primary)){
        scale=cell.h<32?4:2;prepare(scale);
        for(const mode of ['6','7','11','13']){
          try{
            const r=await recognize(crop,mode);
            alternatives.push(normalizeCrop(r.words,cell,pad,scale));
          }catch(error){check();}
        }
      }
      recovered.push({id:cell.id,...chooseReadOnlyCandidate(primary,alternatives)});
    }catch(error){check(); /* Keep whole-page fallback on isolated crop failure. */ }finally{crop.width=0;crop.height=0}
  }
  return {regions:readOnlyRegions(page.words,cells,recovered,W,H),rawText:page.rawText};
}

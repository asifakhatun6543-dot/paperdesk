// All hit testing, editing, and OCR remain in the original page coordinates.
// Only the visual layer turns. Map the browser's rectangles back to that layer.
export function localPoint(x,y,box,angle){
 const u=x-box.left,v=y-box.top
 switch(angle){
  case 90:return [v,box.width-u]
  case 180:return [box.width-u,box.height-v]
  case 270:return [box.height-v,u]
  default:return [u,v]
 }
}
export function localRect(r,box,angle,z=1){
 const a=localPoint(r.left,r.top,box,angle),b=localPoint(r.right,r.bottom,box,angle)
 return {x:Math.min(a[0],b[0])/z,y:Math.min(a[1],b[1])/z,w:Math.abs(a[0]-b[0])/z,h:Math.abs(a[1]-b[1])/z}
}
export function uprightSize(box,angle){
 return angle%180?[box.height,box.width]:[box.width,box.height]
}
export function orientLayer(frame,layer,angle){
 const odd=angle%180
 layer.style.transform=angle?'rotate('+angle+'deg)':''
 // Transform on an unzoomed wrapper. The document can grow after an image
 // decodes or after Word reflows a paragraph, so use its true rendered size.
 const box=layer.getBoundingClientRect()
 frame.style.width=Math.ceil(box.width)+'px'
 frame.style.height=Math.ceil(box.height)+'px'
 layer.style.left=(odd?(box.width-box.height)/2:0)+'px'
 layer.style.top=(odd?(box.height-box.width)/2:0)+'px'
}
export async function rotatedPDF(file,turns,wholeDocument=false,sheets){
 if(!turns||!Object.values(turns).some(Boolean))return file
 const {PDFDocument,degrees}=window.PDFLib
 const doc=await PDFDocument.load(await file.arrayBuffer())
 doc.getPages().forEach((p,i)=>{
  const angle=turns[wholeDocument?0:(sheets?.[i]??i)]||0
  if(angle)p.setRotation(degrees((p.getRotation().angle+angle)%360))
 })
 return new File([await doc.save()],file.name,{type:'application/pdf'})
}

export function turnedCanvas(c,angle,width){
 if(!angle&&!width)return c
 const target=document.createElement('canvas')
 const [w,h]=uprightSize(c,angle)
 target.width=width||w
 target.height=Math.max(1,Math.round(h*target.width/w))
 const ctx=target.getContext('2d')
 ctx.translate(target.width/2,target.height/2)
 ctx.scale(target.width/w,target.height/h)
 ctx.rotate(angle*Math.PI/180)
 ctx.drawImage(c,-c.width/2,-c.height/2)
 return target
}

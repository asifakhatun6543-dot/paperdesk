import {makeRepair,repairPhoto,fitRecording} from './repair.js?v=f67910068220'
function span(o,duration){
 const start=Number(o.start||0),end=o.end?Number(o.end):duration
 if(!(start>=0&&start<end&&end<=duration+.001))throw Error('Choose a time range within '+duration.toFixed(2)+' seconds.')
 return [start,Math.min(duration,end)]
}
export function wav(buffer,o,id){
 const rate=buffer.sampleRate,channels=buffer.numberOfChannels
 const [start,end]=span(o,buffer.duration).map(t=>Math.round(t*rate))
 const length=end-start,size=length*channels*2
 if(!length||size>4294967259)throw Error('This selection cannot fit in a WAV file. Try a shorter clip.')
 const view=new DataView(new ArrayBuffer(44+size))
 const tag=(i,s)=>[...s].forEach((c,k)=>view.setUint8(i+k,c.charCodeAt(0)))
 const word=(i,x)=>view.setUint16(i,x,true),long=(i,x)=>view.setUint32(i,x,true)
 tag(0,'RIFF');long(4,36+size);tag(8,'WAVEfmt ');long(16,16);word(20,1);word(22,channels)
 long(24,rate);long(28,rate*channels*2);word(32,channels*2);word(34,16);tag(36,'data');long(40,size)
 const gain=id==='gainwav'?Number(o.gain)/100:1
 for(let c=0;c<channels;c++){
  const data=buffer.getChannelData(c)
  for(let i=0;i<length;i++){
   const value=data[id==='reversewav'?end-1-i:start+i]*gain
   view.setInt16(44+2*(channels*i+c),Math.max(-32768,Math.min(32767,Math.round(value*32768))),true)
  }
 }
 return new Blob([view],{type:'audio/wav'})
}
function wait(video,event,signal){
 return new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(timeout);video.removeEventListener(event,done);video.removeEventListener('error',fail);signal?.removeEventListener('abort',fail)}
  const done=()=>{stop();resolve()}
  const fail=()=>{stop();reject(Error('Unable to read this video. Try a supported MP4 or WebM.'))}
  const timeout=setTimeout(fail,30000)
  video.addEventListener(event,done);video.addEventListener('error',fail);signal?.addEventListener('abort',fail)
  if(signal?.aborted)fail()
 })
}
export function canRecord(){
 return !!(globalThis.MediaRecorder?.isTypeSupported('video/webm')&&HTMLCanvasElement.prototype.captureStream&&globalThis.AudioContext)
}
export async function mediaOutput(id,o,file){
 if(id==='photo-watermark-remover')return repairPhoto(file,o)
 if(['towav','cutwav','gainwav','reversewav'].includes(id)){
  const ctx=new AudioContext()
  try{
   const audio=await ctx.decodeAudioData(await file.arrayBuffer()).catch(()=>{throw Error('No decodable audio track. Try a WAV, MP3 or WebM with sound.')})
   return wav(audio,o,id)
  }finally{await ctx.close()}
 }
 if(id!=='frame'&&!canRecord())throw Error('WebM recording is unavailable here. Use a recent desktop Chrome or Firefox.')
 const video=document.createElement('video'),canvas=document.createElement('canvas')
 const url=URL.createObjectURL(file),ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 video.muted=true
 video.playsInline=true
 let audio,recorder,stream,interval,abort
 try{
  const ready=wait(video,'loadeddata',o.signal)
  video.src=url
  await ready
  const [start,end]=span(o,video.duration)
  if(start){
   const sought=wait(video,'seeked',o.signal)
   video.currentTime=start
   await sought
  }
  const crop=id==='video-crop'
  const angle=Number(o.angle||0),swap=angle%180!==0
  const x=crop?video.videoWidth*o.left/100:0,y=crop?video.videoHeight*o.top/100:0
  const w=crop?video.videoWidth*o.width/100:video.videoWidth,h=crop?video.videoHeight*o.cropHeight/100:video.videoHeight
  if(x+w>video.videoWidth+.001||y+h>video.videoHeight+.001)throw Error('Keep the crop inside the video.')
  if(id==='video-speed')video.playbackRate=Number(o.speed)/100
  const scale=Math.min(1,parseInt(o.height||h)/h)
  canvas.width=Math.max(1,Math.round((swap?h:w)*scale))
  canvas.height=Math.max(1,Math.round((swap?w:h)*scale))
  const repair=id==='video-watermark-remover'?makeRepair(canvas.width,canvas.height,o.marks):null
  const paint=()=>{
   ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180)
   const W=swap?canvas.height:canvas.width,H=swap?canvas.width:canvas.height
   ctx.drawImage(video,x,y,w,h,-W/2,-H/2,W,H)
   ctx.restore()
   repair?.(ctx)
   stream?.getVideoTracks()[0]?.requestFrame?.()
  }
  paint()
  if(id==='frame')return await new Promise((done,fail)=>canvas.toBlob(b=>b?done(b):fail(Error('Could not save the frame.'))))
  stream=canvas.captureStream(30)
  if(id!=='mute'){
   audio=new AudioContext()
   const destination=audio.createMediaStreamDestination()
   audio.createMediaElementSource(video).connect(destination)
   stream.addTrack(destination.stream.getAudioTracks()[0])
   video.muted=false
   // A browser may suspend audio until a gesture. Do not leave the tool busy.
   if(audio.state==='suspended'){
    let timeout
    try{
     await Promise.race([audio.resume(),new Promise((_,reject)=>{
      timeout=setTimeout(()=>reject(Error('Allow audio playback in this tab and try again.')),5000)
     })])
    }finally{clearTimeout(timeout)}
   }
  }
  const supported=id==='mute'?'video/webm;codecs=vp8':'video/webm;codecs=vp8,opus'
  const mimeType=MediaRecorder.isTypeSupported(supported)?supported:'video/webm'
  recorder=new MediaRecorder(stream,{mimeType,...(id==='video-compress'?{videoBitsPerSecond:1000*Number(o.kbps)}:{})})
  const chunks=[]
  return await new Promise((resolve,reject)=>{
   const stop=()=>{if(recorder.state!=='inactive')recorder.stop();video.pause()}
   abort=()=>{reject(Error('Recording canceled.'));stop()}
   if(o.signal?.aborted)return abort()
   o.signal?.addEventListener('abort',abort,{once:true})
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onerror=()=>reject(Error('Recording failed. Try a shorter clip.'))
   recorder.onstop=()=>{
    if(!chunks.length)return reject(Error('No frames recorded.'))
    const blob=new Blob(chunks,{type:'video/webm'})
    resolve(repair?fitRecording(blob,end-start):blob)
   }
   video.onended=stop
   video.onerror=()=>reject(Error('Playback stopped unexpectedly.'))
   recorder.start()
   paint()
   interval=setInterval(()=>{
    try{paint()}catch(error){reject(error);stop();return}
    if(Number.isFinite(end))o.progress?.(Math.min(100,Math.round(100*(video.currentTime-start)/(end-start))))
    if(video.currentTime>=end)stop()
   },1000/30)
   video.play().catch(reject)
  })
 }finally{
  o.signal?.removeEventListener('abort',abort)
  clearInterval(interval)
  video.onended=video.onerror=null
  if(recorder?.state==='recording')recorder.stop()
  video.pause()
  stream?.getTracks().forEach(t=>t.stop())
  video.removeAttribute('src');video.load()
  URL.revokeObjectURL(url)
  await audio?.close()
 }
}

// A separate worker for each operation ensures that cancellation also frees the WASM heap.
export function localVideoTask(job,signal,progress=()=>{}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(signal.reason)
  if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')return reject(Error('This feature requires browser WebAssembly support.'))
  const worker=new Worker(new URL('./video-worker.js?v=272c33440a59',import.meta.url),{type:'module'})
  const timer=setTimeout(()=>finish(reject,Error('This operation took too long. Try a smaller file.')),job.operation==='parse'?90000:900000)
  function finish(callback,result){
   clearTimeout(timer)
   signal?.removeEventListener('abort',abort)
   worker.terminate()
   callback(result)
  }
  const abort=()=>finish(reject,signal.reason)
  signal?.addEventListener('abort',abort,{once:true})
  worker.onerror=()=>finish(reject,Error('Could not start local processing. Check your browser and connection.'))
  worker.onmessage=({data})=>{
   if(data.progress!==undefined)return progress(data.progress)
   if(data.error)return finish(reject,Error(data.error))
   finish(resolve,data.result)
  }
  try{worker.postMessage(job)}catch(e){finish(reject,e)}
 })
}

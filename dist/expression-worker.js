// Run user-supplied regular expressions off the UI thread with a bounded lifetime.
self.onmessage=({data:{id,source,pattern,flags}})=>{
 try{
  const re=new RegExp(pattern,flags)
  if(id==='regex-splitter')return postMessage({value:source.split(re,10001)})
  const value=[]
  for(const m of source.matchAll(re)){
   if(value.length>=10000)throw Error('Narrow your search to fewer than 10000 matches.')
   value.push(id==='regex-tester'?{offset:m.index,match:m[0],captures:m.slice(1)}:m[0])
  }
  postMessage({value})
 }catch(e){postMessage({error:e.message})}
}

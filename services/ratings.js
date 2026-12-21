// Public counts and write-only comments. Never return stored messages to visitors.
const site='https://pdfwithlove.in'
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':site,'Vary':'Origin',
   'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}
  const respond=(data,status=200)=>Response.json(data,{headers,status})
  if(url.pathname==='/')return new Response('PDFWITHLOVE · Tool ratings',{headers:{'Content-Type':'text/plain'}})
  const tool=url.pathname.match(/^\/v1\/ratings\/([a-z0-9-]{1,30})$/)?.[1]
  if(!tool)return respond({error:'Unknown tool.'},404)
  const origin=request.headers.get('Origin')
  if(origin&&origin!==site)return respond({error:'Unexpected origin.'},403)
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  const write=request.method==='POST'
  if(!write&&request.method!=='GET')return respond({error:'Unsupported method.'},405)
  const count=env.DB.prepare('SELECT COUNT(*) AS count FROM tool_ratings WHERE tool=?').bind(tool)
  if(!write)return respond({count:(await count.first()).count})
  if(origin!==site)return respond({error:'Use the website.'},403)
  if(!request.headers.get('Content-Type')?.startsWith('text/plain')||Number(request.headers.get('Content-Length')||Infinity)>4096)return respond({error:'Invalid request.'},400)
  const data=await request.json().catch(()=>null)
  if(!data||!Number.isInteger(data.stars)||data.stars<1||data.stars>5||
     typeof data.message!=='string'||data.message.length>400||
     typeof data.voter!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(data.voter))
   return respond({error:'Invalid rating.'},400)
  const save=env.DB.prepare(`INSERT INTO tool_ratings(tool,voter,stars,message)
   VALUES(?,?,?,?) ON CONFLICT(tool,voter) DO UPDATE SET stars=excluded.stars,
   message=excluded.message, updated_at=CURRENT_TIMESTAMP`).bind(tool,data.voter,data.stars,data.message.trim())
  const [,totals]=await env.DB.batch([save,count])
  return respond({count:totals.results[0].count,saved:true})
 }
}

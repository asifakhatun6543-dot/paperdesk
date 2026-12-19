import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const base='https://pdfwithlove.in'
const {tools}=JSON.parse(readFileSync(join(root,'dist/catalog.json'),'utf8'))
const check=process.argv.includes('--check')
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function output(path,content){
 const dest=join(root,path)
 if(check){if(!existsSync(dest)||readFileSync(dest,'utf8')!==content)throw Error('Outdated '+path);return}
 mkdirSync(join(dest,'..'),{recursive:true});writeFileSync(dest,content)
}
const url=t=>base+'/tools/'+t.id+'/'
const link=t=>'<a href="/tools/'+t.id+'/">'+esc(t.title)+'</a>'
const shell=(title,description,canonical,body)=>`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<style>body{margin:0;background:#f6f5fc;color:#24223b;font:17px/1.6 system-ui,sans-serif}header,main,footer{max-width:920px;margin:auto;padding:20px}a{color:#5142bd}header a{font-weight:700;text-decoration:none}main{background:white;border-radius:20px;padding:clamp(20px,5vw,48px)}h1{line-height:1.15;font-size:clamp(30px,5vw,48px)}.action{display:inline-block;background:#5746d0;color:white;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:700}li{margin:8px 0}ul{columns:2;column-width:220px}footer{font-size:14px}</style><link rel="stylesheet" href="/dist/footer.css"><script type="module" src="/dist/footer.js"></script></head>
<body><header><a href="/">Paperdesk · PDF With Love</a></header><main>${body}</main><footer class="pd-footer"><a href="/tools/">All document tools</a> · <a href="/">Open workspace</a></footer></body></html>\n`
for(const [alias,id] of [['htmltopdf','htmlpdf'],['pdftohtml','pdfhtml']]){
 const dest='/?tool='+id
 output(alias+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${dest}"><link rel="canonical" href="${base}/tools/${id}/"><title>Open Paperdesk</title></head><body><a href="${dest}">Open converter</a></body></html>\n`)
}
for(const t of tools){
 if(!/^[a-z0-9-]+$/.test(t.id))throw Error('Invalid id')
 const formats=t.accept.map(x=>x.toUpperCase()).join(', ')
 const related=tools.filter(x=>x.group===t.group&&x.id!==t.id).slice(0,6)
 const description=(t.title+' in Paperdesk. '+t.details).slice(0,160)
 const steps=t.accept.length?`<li>Open the workspace and choose your ${esc(formats)} file${t.many?'s':''}.</li>`:'<li>Open the workspace and enter your values.</li>'
 const guide=t.id==='video'?'<li>Paste an authorized direct HTTPS video URL.</li><li>Choose Fetch video and review the preview. For social posts, use the official service options instead.</li><li>Download the file once it is ready.</li>':steps+'<li>Review the available settings and make your changes.</li><li>Export your result and check it before sharing.</li>'
 const body=`<p><a href="/tools/">All tools</a> / ${esc(t.group)}</p><h1>${esc(t.title)}</h1>
<p>${esc(t.details)}</p><p><a class="action" href="/?tool=${t.id}">Open ${esc(t.title)}</a></p>
<h2>How to use</h2><ol>${guide}</ol>
<p>Output format · ${esc(t.out.toUpperCase()||'See workspace')}</p><h2>Related tools</h2><ul>${related.map(x=>'<li>'+link(x)+'</li>').join('')}</ul>`
 output('tools/'+t.id+'/index.html',shell(t.title+' | Paperdesk',description,url(t),body))
}
output('tools/index.html',shell('All document tools | Paperdesk','Browse Paperdesk PDF, Word, presentation and spreadsheet tools.',base+'/tools/',`<h1>Document tools</h1>${[...new Set(tools.map(t=>t.group))].map(g=>`<h2>${esc(g)}</h2><ul>${tools.filter(t=>t.group===g).map(t=>'<li>'+link(t)+'</li>').join('')}</ul>`).join('')}`))
output('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[base+'/',base+'/tools/',...tools.map(url)].map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>\n')
output('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n')

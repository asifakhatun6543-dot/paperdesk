import {resourceLinks,comparisons} from '../dist/resources.js'
import {company,companyPages} from './company.mjs'
import {writeResources} from './resources.mjs'
import {createHash} from 'node:crypto'
import {howToPage,chapterByTool} from './guides.mjs'
import {categories,categoryPath} from '../dist/categories.js'
import {pages} from './pages.mjs'
import {article} from './page-layout.mjs'
import {compressors,presets,sizeLabel} from '../dist/targets.js'
import {homepage,searchMeta,benefits,promiseFor,quickNav} from '../dist/search-meta.js'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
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
const social=(title,desc,url)=>`<meta property="og:site_name" content="PDFWITHLOVE"><meta property="og:type" content="website"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">`
const schema=data=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...data}).replaceAll('<','\\u003c')+'</script>'
const organization={'@type':'Organization','@id':base+'/#organization',name:'PDFWITHLOVE',url:base+'/',logo:base+'/dist/mark.svg'}
const website={'@type':'WebSite',name:'PDFWITHLOVE','@id':base+'/#website',alternateName:'pdfwithlove.in',url:base+'/',publisher:{'@id':organization['@id']}}
const trail=(...parts)=>schema({'@type':'BreadcrumbList',itemListElement:[['PDFWITHLOVE','/'],...parts].map(([name,path],i)=>({
 '@type':'ListItem',position:i+1,name,item:base+path
}))})
const library=['All tools','/tools/']
const groups=[...new Set(tools.map(t=>t.group))]
const groupLink=g=>'<a href="'+categoryPath(g)+'">'+esc(g)+'</a>'
const homeMeta=`<title>${esc(homepage.title)}</title>
<meta name="description" content="${esc(homepage.description)}">
${social(homepage.title,homepage.description,base+'/')}
${schema(website)}
${schema(organization)}`
const destinations=Object.keys(pages)
const baseFooter='<footer data-nosnippet class="pd-footer">'+quickNav+Object.entries(company).map(([slug,label])=>'<a href="/'+slug+'/">'+label+'</a>').join('')+'<section class="pd-resources"><h2>Resources</h2>'+resourceLinks()+'</section>'+destinations.map(key=>'<a href="/'+key+'/">'+esc(pages[key][1])+'</a>').join('')+'</footer>'
const intro=`<section class="hero"><div><h1>${esc(homepage.heading)}</h1><p>${esc(homepage.intro)}</p><small class="benefits">${benefits}</small></div><img src="./workshop.svg" alt=""></section>
<section><h2>Popular tools</h2>${quickNav}</section>
<section><h2>Tool categories</h2><nav class="categoryBar" aria-label="Tool categories">${groups.map(groupLink).join('')}</nav></section>`
for(const path of ['index.html','dist/index.html']){
 const html=readFileSync(join(root,path),'utf8')
 output(path,html.replace(/<footer[^>]*class="pd-footer"[\s\S]*?<\/footer>/,baseFooter).replace(/<title>[\s\S]*?(?=<link rel="canonical")/,homeMeta+'\n').replace(/<main id="main" aria-live="polite">[\s\S]*?<\/main>/,'<main id="main" aria-live="polite">'+intro+'</main>'))
}
// Fingerprint shared public assets after refresh-assets has updated their imports.
const assets=new Map()
function versioned(html){
 return html.replace(/\/dist\/([a-z-]+\.(?:js|css|json))(?:\?v=[a-f0-9]+)?(?=")/g,(_,name)=>{
  if(!assets.has(name)){
   const hash=createHash('sha256').update(readFileSync(join(root,'dist',name))).digest('hex').slice(0,12)
   assets.set(name,'/dist/'+name+'?v='+hash)
  }
  return assets.get(name)
 })
}
output('404.html',versioned(readFileSync(join(root,'404.html'),'utf8')))
const {languages}=await import('../dist/language.js')
const distHomeHtml=readFileSync(join(root,'dist/index.html'),'utf8')
for(const code of Object.keys(languages)){
 if(code==='en')continue
 const dirAttr=(code==='ar'||code==='ur')?' dir="rtl"':''
 const langPage=distHomeHtml
  .replace(/<html lang="en">/i,`<html lang="${code}"${dirAttr}>`)
  .replace(/<script>\s*try\{document\.documentElement\.dataset\.theme/i,`<script>try{localStorage.setItem('paperdeskLanguage','${code}')}catch{}\n</script>\n<script>try{document.documentElement.dataset.theme`)
  .replace(/rel="canonical" href="https:\/\/pdfwithlove\.in\/"/,`rel="canonical" href="${base}/${code}/"`)
  .replace(/(href|src)="\.\/([^"]+)"/g,'$1="/dist/$2"')
 output(`${code}/index.html`,langPage)
}
const shell=(title,description,canonical,body,head="")=>versioned(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><link rel="preload" as="fetch" href="/dist/catalog.json" crossorigin>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${social(title,description,canonical)}${head}
<link rel="icon" href="/dist/mark.svg">
<script>try{document.documentElement.dataset.theme=localStorage.paperdeskTheme==='dark'?'dark':'light'}catch{}</script>
${['style','design','appearance','polish','footer'].map(x=>'<link rel="stylesheet" href="/dist/'+x+'.css">').join('')}
<script type="module" src="/dist/directory.js"></script><script type="module" src="/dist/footer.js"></script></head>
<body class="publicPage"><div class="stage"><header data-nosnippet><a class="brand miniHome" href="/"><img src="/dist/mark.svg" width="32" alt="">PDFWITHLOVE</a><div class="spacer"></div><a class="mobileTools" href="/tools/">All tools</a><button id="theme" aria-label="Theme">◐</button></header>${body}${baseFooter}</div></body></html>\n`)
output('guides/index.html',shell('PDF Editor, OCR, Image & Office Guides | PDFWITHLOVE',
 'Learn how to edit and sign PDFs, scan images to text, compress documents, convert Word files and resize photos with free browser tools.',
 base+'/guides/',howToPage(tools,searchMeta,esc),trail(['How-to guides','/guides/'])+'<link rel="stylesheet" href="/dist/guides.css"><script type="module" src="/dist/guides.js"></script>'))
companyPages({output,base,shell,trail,count:tools.length})
writeResources({base,tools,groups,shell,output,trail,esc,searchMeta})
for(const id of destinations){
 const [,title,lead]=pages[id]
 if(!existsSync(join(root,'dist/photos',id+'.jpg')))throw Error('Missing page photo '+id)
 output(id+'/index.html',shell(title+' | PDFWITHLOVE',lead,base+'/'+id+'/',article(id,tools,esc),trail([title,'/'+id+'/'])))
}
for(const [alias,id] of [['htmltopdf','htmlpdf'],['pdftohtml','pdfhtml']]){
 const dest='/tools/'+id+'/'
 output(alias+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><script>
document.documentElement.classList.add('pwlLoading')
setTimeout(()=>document.documentElement.classList.remove('pwlLoading'),8000)
</script><meta http-equiv="refresh" content="0;url=${dest}"><link rel="canonical" href="${base}/tools/${id}/"><title>${esc(searchMeta(tools.find(t=>t.id===id)).title)}</title><meta name="description" content="${esc(searchMeta(tools.find(t=>t.id===id)).description)}"></head><body><a href="${dest}">Open converter</a></body></html>\n`)
}
function targets(t){
 if(!compressors[t.id])return ''
 const subject={compress:'a PDF',compact:'a PDF without flattening text',jpgsmall:'an image',officezip:'an Office file'}[t.id]
 const chips=presets.map(s=>`<button name="target" value="${s}">Under ${sizeLabel(s)}</button>`).join('')
 return `<section class="sizeGuide"><h2>Compress ${subject} to a target size</h2>
 <p>${esc(compressors[t.id])} Choose an upload limit and check the resulting size before sharing. Some files cannot be reduced enough.</p>
 <form action="/" method="get" class="sizeList"><input type="hidden" name="tool" value="${t.id}">${chips}<button name="target" value="custom">Custom KB, MB or GB</button></form></section>`
}
for(const t of tools){
 if(!/^[a-z0-9-]+$/.test(t.id))throw Error('Invalid id')
 const formats=t.folder?'folder':t.accept.includes('*')?'local':t.accept.map(x=>x.toUpperCase()).join(', ')
 const related=tools.filter(x=>x.group===t.group&&x.id!==t.id).slice(0,6)
 const {title,description,summary,question,answer}=searchMeta(t)
 const steps=t.id==='scanpdf'?'<li>Open your camera to capture a page or select pictures from your gallery.</li>':t.folder?'<li>Choose a folder on your device.</li>':t.accept.length?`<li>Open the workspace and choose your ${esc(formats)} file${t.many?'s':''}.</li>`:'<li>Open the workspace and enter your values.</li>'
 const guide=steps+(t.id==='scanpdf'?'<li>Review the page order, rotation, paper size and colors.</li><li>Choose Create PDF to download a single document.</li>':'<li>Review the available settings and make your changes.</li><li>Export your result and check it before sharing.</li>')
 const chapter=chapterByTool.get(t.id)
 const more=chapter?` · <a href="/guides/#${chapter.slug}">${esc(chapter.label)} guides</a>`:''
 const structured=trail(library,[t.group,categoryPath(t.group)],[t.title,'/tools/'+t.id+'/'])
 const body=`<main class="single" data-tool="${t.id}"><nav class="crumbtrail" aria-label="Breadcrumb"><a href="/">PDFWITHLOVE</a> / <a href="/tools/">All tools</a> / ${groupLink(t.group)}${more}</nav>
<section class="introTool"><div><div class="eyebrow">${esc(t.group)}</div><h1>${esc(t.title)}</h1>
<p>${esc(summary)}</p>${t.accept.length?`<small class="benefits">${esc(promiseFor(t))}</small>`:''}<form action="/" method="get"><input type="hidden" name="tool" value="${t.id}"><button class="action primary">Open ${esc(t.title)} →</button></form></div><span class="spot" data-icon="${t.id}">${esc(t.out.toUpperCase())}</span></section>
${targets(t)}<div id="instructions">${t.details===summary?'':'<p>'+esc(t.details)+'</p>'}<div data-nosnippet><h2>How to use</h2><ol>${guide}</ol></div>${question?'<h2>'+esc(question)+'</h2><p>'+esc(answer)+'</p>':''}<h2>Related tools</h2><ul>${related.map(x=>'<li>'+link(x)+'</li>').join('')}</ul></div></main>`
 output('tools/'+t.id+'/index.html',shell(title,description,url(t),body,structured))
}
const filters=groups.map((g,i)=>`<a data-filter="g${i}" href="#group-${i}">${esc(g)}</a>`).join('')
import {topics} from '../dist/search-topics.js'
const card=t=>`<a ${topics[t.id]?'data-search="'+esc(topics[t.id].keywords.join(' '))+'" ':''}href="/tools/${t.id}/"><span class="markslot" data-icon="${t.id}"></span><span><strong>${esc(t.title)}</strong><small>${esc(t.details)}</small></span><b>↗</b></a>`
const shelves=groups.map((g,i)=>{
 const list=tools.filter(t=>t.group===g)
 return `<section class="shelf" id="group-${i}" data-group="g${i}"><h2>${groupLink(g)} <small>${list.length}</small></h2><div class="shelfGrid">${list.map(card).join('')}</div></section>`
}).join('')
const directory=`<main class="directory"><section class="collection"><div><div class="eyebrow">PDFWITHLOVE library</div><h1>All tools</h1><p>${tools.length} tools for documents, images, audio, video, design, data and more.</p><small class="benefits">${benefits}</small></div><div class="artstack" aria-hidden="true"><i>PDF</i><i>DOC</i><i>XLS</i></div></section><div class="findTools" hidden><label for="findTool">Find a tool</label><input id="findTool" type="search" autocomplete="off" placeholder="Try PDF, crop, QR or JSON"><span id="findCount" role="status"></span></div><div id="all" class="categoryBar" aria-label="Filter tools"><a data-filter="" href="#all" aria-current="true">All ${tools.length}</a>${filters}</div>${shelves}</main>`
output('tools/index.html',shell('All Tools – PDF, Word, Image & More | PDFWITHLOVE','Browse '+tools.length+' free tools by category. Edit PDFs and Word documents, compress files, scan photos to PDF or convert PDF to Word.',base+'/tools/',directory,trail(library)))
for(const g of groups){
 const [,heading,description]=categories[g]
 const path=categoryPath(g)
 const list=tools.filter(t=>t.group===g)
 const body=`<main class="single"><nav class="crumbtrail" aria-label="Breadcrumb"><a href="/">PDFWITHLOVE</a> / <a href="/tools/">All tools</a></nav>
 <section class="collection"><div><div class="eyebrow">${list.length} tools</div><h1>${esc(heading)}</h1><p>${esc(description)}</p></div></section>
 <section class="shelf"><h2>${esc(g)}</h2><div class="shelfGrid">${list.map(card).join('')}</div></section></main>`
 output(path.slice(1)+'index.html',shell(heading+' | PDFWITHLOVE',description,base+path,body,trail(library,[heading,path])))
}
// List canonical destinations only. Avoid speculative modification dates.
const urls=[base+'/',base+'/tools/',base+'/guides/',...Object.keys(company).map(key=>base+'/'+key+'/'),...comparisons.map(([slug])=>base+'/'+slug+'/'),...destinations.map(id=>base+'/'+id+'/'),...groups.map(g=>base+categoryPath(g)),...tools.map(url)]
if(new Set(urls).size!==urls.length)throw Error('Duplicate URL in sitemap')
output('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>\n')
output('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n')
